import {
	ActionRowBuilder,
	ComponentType,
	MessageFlags,
	SlashCommandBuilder,
	StringSelectMenuBuilder,
} from "discord.js";
import { db, users } from "@/db/index.ts";
import type { Command } from "@/interfaces/Command.ts";

export const command: Command = {
	name: "config",
	ownerOnly: false,
	cooldown: 0,
	usage: "config",
	data: new SlashCommandBuilder()
		.setName("config")
		.setDescription("Configure your personal preferences"),
	execute: async (_, interaction) => {
		const menu = new StringSelectMenuBuilder()
			.setCustomId("config-temperature-unit")
			.setPlaceholder("Choose your temperature unit")
			.addOptions(
				{ label: "Celsius", value: "celsius" },
				{ label: "Fahrenheit", value: "fahrenheit" },
			);
		const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu);
		const message = await interaction.reply({
			content: "Choose your temperature unit (default: Celsius).",
			components: [row],
			flags: MessageFlags.Ephemeral,
			withResponse: true,
		});
		const reply = message.resource?.message;
		if (!reply) {
			await interaction.editReply({ content: "Could not open the configuration menu. Please try again.", components: [] });
			return;
		}

		const collector = reply.createMessageComponentCollector({
			componentType: ComponentType.StringSelect,
			time: 60_000,
		});
		collector.on("collect", async (selection) => {
			try {
				if (selection.user.id !== interaction.user.id) {
					await selection.reply({ content: "This menu belongs to another user.", flags: MessageFlags.Ephemeral });
					return;
				}
				if (selection.customId !== "config-temperature-unit") return;
				const unit = selection.values[0];
				if (unit !== "celsius" && unit !== "fahrenheit") {
					await selection.reply({ content: "Invalid temperature unit.", flags: MessageFlags.Ephemeral });
					return;
				}
				collector.stop("selected");
				await selection.deferUpdate();
				try {
					await db.insert(users).values({ id: interaction.user.id, affection: 0, temperatureUnit: unit })
						.onConflictDoUpdate({ target: users.id, set: { temperatureUnit: unit } });
				} catch (error) {
					console.error("Failed to save temperature preference:", error);
					await interaction.editReply({ content: "Could not save your preference. Please try again.", components: [] });
					return;
				}
				await interaction.editReply({ content: `Temperature unit set to ${unit === "celsius" ? "Celsius" : "Fahrenheit"}.`, components: [] });
			} catch (error) {
				console.error("Failed to handle configuration selection:", error);
			}
		});
		collector.on("end", (_collected, reason) => {
			if (reason === "time") {
				interaction.editReply({ content: "Configuration menu expired. Run /config to try again.", components: [] })
					.catch((error) => console.error("Failed to expire configuration menu:", error));
			}
		});
	},
};
