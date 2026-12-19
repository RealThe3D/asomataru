import { Colors, EmbedBuilder, SlashCommandBuilder } from "discord.js";
import type { Command } from "@/interfaces/Command.ts";

export const command: Command = {
	name: "coinflip",
	ownerOnly: false,
	cooldown: 2,
	usage: "coinflip",
	data: new SlashCommandBuilder()
		.setName("coinflip")
		.setDescription("Flips a coin and returns heads or tails"),
	execute: async (_, interaction) => {
		const result = Math.random() < 0.5 ? "Heads" : "Tails";
		const embed = new EmbedBuilder()
			.setColor(Colors.Gold)
			.setTitle("🪙 Coin Flip")
			.setDescription(`The coin landed on **${result}**!`)
			.addFields({ name: "Odds", value: "Heads: 50% • Tails: 50%" })
			.setFooter({ text: `Flipped by ${interaction.user.username}` })
			.setTimestamp();

		await interaction.reply({ embeds: [embed] });
	},
};
