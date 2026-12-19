import axios from "axios";
import { Colors, EmbedBuilder, SlashCommandBuilder } from "discord.js";
import { eq } from "drizzle-orm";
import { getOrFetchCached } from "@/core/redis.ts";
import { celsiusToFahrenheit } from "@/constants/math/temp_conversion.ts";
import { db, users } from "@/db/index.ts";
import {
	type CurrentWeather,
	conditions,
	type DailyWeather,
	type Location,
	type WeatherCategory,
} from "@/declarations/weather.ts";
import type { Command } from "@/interfaces/Command.ts";

const LOCATION_CACHE_PREFIX = "weather:location:";
const FORECAST_CACHE_PREFIX = "weather:forecast:";
const LOCATION_CACHE_TTL_SECONDS = 24 * 60 * 60;
const FORECAST_CACHE_TTL_SECONDS = 5 * 60;

interface ForecastResponse {
	current?: CurrentWeather;
	daily?: DailyWeather;
}

export const command: Command = {
	name: "weather",
	ownerOnly: false,
	cooldown: 0,
	usage: "weather <city>",
	data: new SlashCommandBuilder()
		.setName("weather")
		.setDescription("Show the current weather for a city")
		.addStringOption((option) =>
			option
				.setName("city")
				.setDescription("City name (for example, New York City)")
				.setRequired(true),
		),
	execute: async (_, interaction) => {
		await interaction.deferReply();
		const city = interaction.options.getString("city", true).trim();
		if (!city) {
			await interaction.editReply("Please enter a city name.");
			return;
		}

		try {
			const [preferences] = await db
				.select({ temperatureUnit: users.temperatureUnit })
				.from(users)
				.where(eq(users.id, interaction.user.id));
			const isImperial = preferences?.temperatureUnit === "fahrenheit";

			const formatTemperature = (celsius: number) => {
				const value = isImperial
					? Math.round(celsiusToFahrenheit(celsius))
					: Math.round(celsius);
				return `${value}${isImperial ? "° F" : "° C"}`;
			};
			const formatWindSpeed = (kmh: number) => {
				const value = isImperial ? Math.round(kmh * 0.62) : Math.round(kmh);
				return `${value} ${isImperial ? "mph" : "km/h"}`;
			};

			const location = await fetchLocation(city);
			if (!location) {
				await interaction.editReply(
					"No matching location found. Try another city name.",
				);
				return;
			}

			const forecast = await fetchForecast(location);
			const weather = forecast?.current;
			if (!weather) {
				throw new Error("Incomplete weather data");
			}
			const precipitationChance =
				forecast.daily?.precipitation_probability_max?.[0] ?? 0;

			const locationName = [
				...new Set(
					[location.name, location.admin1, location.country].filter(Boolean),
				),
			].join(", ");

			const isDay = weather.is_day === 1;
			const condition = conditions[weather.weather_code];
			const conditionEmoji = condition
				? isDay
					? condition.dayEmoji
					: (condition.nightEmoji ?? condition.dayEmoji)
				: "🌡️";
			const conditionLabel = condition?.label ?? "Unknown conditions";
			const cloudsLabel = condition
				? isDay
					? condition.clouds
					: (condition.nightClouds ?? condition.clouds)
				: "Unknown";

			const windDirection = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][
				Math.round(weather.wind_direction_10m / 45) % 8
			];

			const embed = new EmbedBuilder()
				.setColor(getEmbedColor(condition?.category, isDay))
				.setTitle(`🌍 Weather in ${locationName}`)
				.setDescription(
					`## ${conditionEmoji} ${conditionLabel}\n**${formatTemperature(weather.temperature_2m)}**`,
				)
				.addFields(
					{
						name: "💨 Wind",
						value: `${formatWindSpeed(weather.wind_speed_10m)} ${windDirection}`,
						inline: true,
					},
					{
						name: "💧 Humidity",
						value: `${Math.round(weather.relative_humidity_2m)}%`,
						inline: true,
					},
					{
						name: "🌧️ Precipitation",
						value: `${Math.round(precipitationChance)}%`,
						inline: true,
					},
					{
						name: "☁️ Clouds",
						value: cloudsLabel,
						inline: true,
					},
					{
						name: "🕒 Last Updated",
						value: `<t:${weather.time}:f> (<t:${weather.time}:R>)`,
						inline: false,
					},
				)
				.setFooter({ text: "Weather: Open-Meteo • Location data: GeoNames" });
			await interaction.editReply({ embeds: [embed] });
		} catch (error) {
			console.error("Weather command failed:", error);
			await interaction.editReply(
				"Sorry, I couldn't retrieve the weather right now. Please try again later.",
			);
		}
	},
};

const isValidLocation = (value: unknown): value is Location => {
	if (!value || typeof value !== "object") return false;
	const loc = value as Partial<Location>;
	return (
		typeof loc.name === "string" &&
		loc.name.length > 0 &&
		typeof loc.latitude === "number" &&
		Number.isFinite(loc.latitude) &&
		typeof loc.longitude === "number" &&
		Number.isFinite(loc.longitude)
	);
};

const isValidForecast = (
	value: unknown,
): value is ForecastResponse & { current: CurrentWeather } => {
	if (!value || typeof value !== "object") return false;
	const forecast = value as Partial<ForecastResponse>;
	const current = forecast.current;
	if (!current) return false;
	return true;
};

const fetchLocation = (city: string): Promise<Location | null> => {
	const key = `${LOCATION_CACHE_PREFIX}${city.toLowerCase()}`;
	return getOrFetchCached({
		key,
		ttlSeconds: LOCATION_CACHE_TTL_SECONDS,
		isValid: isValidLocation,
		fetcher: async () => {
			const { data: geocoding } = await axios.get<{ results?: Location[] }>(
				"https://geocoding-api.open-meteo.com/v1/search",
				{
					params: {
						name: city,
						count: "1",
						language: "en",
						format: "json",
					},
					timeout: 10_000,
				},
			);
			return geocoding.results?.[0] ?? null;
		},
	});
};

const fetchForecast = (
	location: Location,
): Promise<(ForecastResponse & { current: CurrentWeather }) | null> => {
	const key = `${FORECAST_CACHE_PREFIX}${location.latitude}:${location.longitude}`;
	return getOrFetchCached({
		key,
		ttlSeconds: FORECAST_CACHE_TTL_SECONDS,
		isValid: isValidForecast,
		fetcher: async () => {
			const { data: forecast } = await axios.get<ForecastResponse>(
				"https://api.open-meteo.com/v1/forecast",
				{
					params: {
						latitude: String(location.latitude),
						longitude: String(location.longitude),
						current:
							"temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,is_day,weather_code",
						daily: "precipitation_probability_max",
						forecast_days: "1",
						timezone: "auto",
						timeformat: "unixtime",
					},
					timeout: 10_000,
				},
			);
			return forecast;
		},
	});
};

const getEmbedColor = (
	category: WeatherCategory | undefined,
	isDay: boolean,
): number => {
	switch (category) {
		case "clear":
			return isDay ? 0xf5b041 : 0x2c3e50;
		case "cloudy":
		case "fog":
			return isDay ? 0x95a5a6 : 0x5d6d7e;
		case "drizzle":
		case "rain":
			return 0x3498db;
		case "snow":
			return 0xaed6f1;
		case "storm":
			return 0x5b2c6f;
		default:
			return Colors.Blue;
	}
};
