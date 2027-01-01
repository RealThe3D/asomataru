import { Colors, EmbedBuilder, SlashCommandBuilder, time } from "discord.js";
import type { Command } from "@/interfaces/Command.ts";

export const command: Command = {
	name: "time",
	cooldown: 10,
	ownerOnly: false,
	usage: "time",
	data: new SlashCommandBuilder()
		.setName("time")
		.setDescription("Shows what time it is"),
	execute: async (_, interaction) => {
		const now = new Date();

		const embed = new EmbedBuilder()
			.setColor(Colors.Blurple)
			.setTitle("🕒 Current Time")
			.setDescription(`It is currently ${time(now)}`)
			.setFooter({ text: `Requested by ${interaction.user.username}` })
			.setTimestamp(now);

		await interaction.reply({ embeds: [embed] });
	},
};
