export interface Location {
	name: string;
	admin1?: string;
	country?: string;
	latitude: number;
	longitude: number;
}

export interface CurrentWeather {
	time: number;
	temperature_2m: number;
	relative_humidity_2m: number;
	wind_speed_10m: number;
	wind_direction_10m: number;
	is_day: number;
	weather_code: number;
}

export interface DailyWeather {
	precipitation_probability_max?: number[];
}

export type WeatherCategory =
	| "clear"
	| "cloudy"
	| "fog"
	| "drizzle"
	| "rain"
	| "snow"
	| "storm";

export interface ConditionInfo {
	dayEmoji: string;
	nightEmoji?: string;
	label: string;
	clouds: string;
	nightClouds?: string;
	category: WeatherCategory;
}

export const conditions: Record<number, ConditionInfo> = {
	0: {
		dayEmoji: "☀️",
		nightEmoji: "🌙",
		label: "Clear sky",
		clouds: "Sunny",
		nightClouds: "Clear",
		category: "clear",
	},
	1: {
		dayEmoji: "🌤️",
		nightEmoji: "🌙",
		label: "Mainly clear",
		clouds: "Sunny",
		nightClouds: "Clear",
		category: "clear",
	},
	2: {
		dayEmoji: "⛅",
		nightEmoji: "☁️",
		label: "Partly cloudy",
		clouds: "Partly cloudy",
		category: "cloudy",
	},
	3: {
		dayEmoji: "☁️",
		label: "Overcast",
		clouds: "Mostly cloudy",
		category: "cloudy",
	},
	45: {
		dayEmoji: "🌫️",
		label: "Fog",
		clouds: "Foggy",
		category: "fog",
	},
	48: {
		dayEmoji: "🌫️",
		label: "Rime fog",
		clouds: "Foggy",
		category: "fog",
	},
	51: {
		dayEmoji: "🌦️",
		nightEmoji: "🌧️",
		label: "Light drizzle",
		clouds: "Mostly cloudy",
		category: "drizzle",
	},
	53: {
		dayEmoji: "🌦️",
		nightEmoji: "🌧️",
		label: "Moderate drizzle",
		clouds: "Mostly cloudy",
		category: "drizzle",
	},
	55: {
		dayEmoji: "🌧️",
		label: "Dense drizzle",
		clouds: "Mostly cloudy",
		category: "drizzle",
	},
	56: {
		dayEmoji: "🌧️",
		label: "Light freezing drizzle",
		clouds: "Mostly cloudy",
		category: "drizzle",
	},
	57: {
		dayEmoji: "🌧️",
		label: "Dense freezing drizzle",
		clouds: "Mostly cloudy",
		category: "drizzle",
	},
	61: {
		dayEmoji: "🌧️",
		label: "Light rain",
		clouds: "Mostly cloudy",
		category: "rain",
	},
	63: {
		dayEmoji: "🌧️",
		label: "Moderate rain",
		clouds: "Mostly cloudy",
		category: "rain",
	},
	65: {
		dayEmoji: "🌧️",
		label: "Heavy rain",
		clouds: "Mostly cloudy",
		category: "rain",
	},
	66: {
		dayEmoji: "🌧️",
		label: "Light freezing rain",
		clouds: "Mostly cloudy",
		category: "rain",
	},
	67: {
		dayEmoji: "🌧️",
		label: "Heavy freezing rain",
		clouds: "Mostly cloudy",
		category: "rain",
	},
	71: {
		dayEmoji: "🌨️",
		label: "Light snowfall",
		clouds: "Mostly cloudy",
		category: "snow",
	},
	73: {
		dayEmoji: "🌨️",
		label: "Moderate snowfall",
		clouds: "Mostly cloudy",
		category: "snow",
	},
	75: {
		dayEmoji: "❄️",
		label: "Heavy snowfall",
		clouds: "Mostly cloudy",
		category: "snow",
	},
	77: {
		dayEmoji: "🌨️",
		label: "Snow grains",
		clouds: "Mostly cloudy",
		category: "snow",
	},
	80: {
		dayEmoji: "🌦️",
		nightEmoji: "🌧️",
		label: "Light rain showers",
		clouds: "Partly cloudy",
		category: "rain",
	},
	81: {
		dayEmoji: "🌧️",
		label: "Moderate rain showers",
		clouds: "Mostly cloudy",
		category: "rain",
	},
	82: {
		dayEmoji: "🌧️",
		label: "Heavy rain showers",
		clouds: "Mostly cloudy",
		category: "rain",
	},
	85: {
		dayEmoji: "🌨️",
		label: "Light snow showers",
		clouds: "Partly cloudy",
		category: "snow",
	},
	86: {
		dayEmoji: "❄️",
		label: "Heavy snow showers",
		clouds: "Mostly cloudy",
		category: "snow",
	},
	95: {
		dayEmoji: "⛈️",
		label: "Thunderstorm",
		clouds: "Thunderstorm",
		category: "storm",
	},
	96: {
		dayEmoji: "⛈️",
		label: "Thunderstorm with slight hail",
		clouds: "Thunderstorm",
		category: "storm",
	},
	99: {
		dayEmoji: "⛈️",
		label: "Thunderstorm with heavy hail",
		clouds: "Thunderstorm",
		category: "storm",
	},
};
