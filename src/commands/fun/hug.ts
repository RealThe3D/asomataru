import axios from "axios";
import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import { eq } from "drizzle-orm";
import { db, ensureUser, increment, users as usersTable } from "@/db/index.ts";
import type { Command } from "@/interfaces/Command.ts";

export const command: Command = {
	name: "hug",
	ownerOnly: false,
	cooldown: 3,
	usage: "hug (@mention or userID)",
	data: new SlashCommandBuilder()
		.setName("hug")
		.setDescription("Hug someone")
		.addUserOption((option) =>
			option
				.setName("user")
				.setDescription(
					"User to target. If omitted, uses the user of this command as the target.",
				),
		),
	execute: async (_, interaction) => {
		const user = interaction.options.getUser("user") || interaction.user;
		const embed = new EmbedBuilder().setColor("#FFB6C1");
		const { data } = await axios.get("https://nekos.life/api/v2/img/hug");

		if (user.id === interaction.user.id) {
			embed.setTitle("They... hugged themselves?");
		} else {
			await ensureUser(user.id);

			embed.setTitle(`${interaction.user.username} hugged ${user.username}!`);

			const userData = await db
				.update(usersTable)
				.set({
					affection: increment(usersTable.affection, 10),
				})
				.where(eq(usersTable.id, interaction.user.id))
				.returning();

			embed.setFooter({
				text: `You've gained 10 affection for being generous! You now have ${userData[0].affection} Affection!`,
			});
		}
		embed.setImage(data.url);

		await interaction.reply({ embeds: [embed] });
	},
};
