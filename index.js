require("dotenv").config();
const { Client, GatewayIntentBits, SlashCommandBuilder, Routes, PermissionFlagsBits } = require("discord.js");
const { REST } = require("@discordjs/rest");
const cron = require("node-cron");

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

// ---- Slash Commands ----
const commands = [
  new SlashCommandBuilder()
    .setName("parlay")
    .setDescription("Send a parlay")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator) // admin only
    .addStringOption(o =>
      o.setName("message")
       .setDescription("Parlay details")
       .setRequired(true)
    )
    .addUserOption(o =>
      o.setName("user")
       .setDescription("Send to a user")
    )
    .addRoleOption(o =>
      o.setName("role")
       .setDescription("Send to a role")
    )
    .addChannelOption(o =>
      o.setName("channel")
       .setDescription("Send to a channel")
    )
].map(c => c.toJSON());

const rest = new REST({ version: "10" }).setToken(process.env.TOKEN);

(async () => {
  try {
    await rest.put(
      Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
      { body: commands }
    );
    console.log("✅ Slash commands registered");
  } catch (err) {
    console.error(err);
  }
})();

// ---- Manual Parlay Command ----
client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName !== "parlay") return;

  const msg = interaction.options.getString("message");
  const user = interaction.options.getUser("user");
  const role = interaction.options.getRole("role");
  const channel = interaction.options.getChannel("channel");

  const text = `📊 **New Parlay** 📊\n\n${msg}`;

  if (user) await user.send(text).catch(() => {});
  if (channel) await channel.send(text).catch(() => {});

  if (role) {
    const members = await interaction.guild.members.fetch();
    members.filter(m => m.roles.cache.has(role.id))
      .forEach(m => m.send(text).catch(() => {}));
  }

  await interaction.reply({ content: "✅ Parlay sent", ephemeral: true });
});

// ---- Scheduled Parlays ----
// Example: Edit this array to add your scheduled parlays
const scheduledParlays = [
  {
    day: "Monday",
    time: "14:00", // 24h format
    channelId: "YOUR_CHANNEL_ID",
    message: "Team A vs Team B, Team C vs Team D"
  },
  {
    day: "Wednesday",
    time: "18:00",
    channelId: "YOUR_CHANNEL_ID",
    message: "Team E vs Team F"
  }
];

const days = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];

client.on("ready", () => {
  console.log(`${client.user.tag} is online!`);

  cron.schedule("* * * * *", async () => { // runs every minute
    const now = new Date();
    const currentDay = days[now.getDay()];
    const currentTime = now.getHours().toString().padStart(2,"0") + ":" + now.getMinutes().toString().padStart(2,"0");

    for (const parlay of scheduledParlays) {
      if (parlay.day === currentDay && parlay.time === currentTime) {
        try {
          const channel = await client.channels.fetch(parlay.channelId);
          if (channel) {
            channel.send(`📊 **Scheduled Parlay** 📊\n\n${parlay.message}`);
            console.log(`Parlay sent: ${parlay.message}`);
          }
        } catch (err) {
          console.error(`Failed to send scheduled parlay: ${err}`);
        }
      }
    }
  });
});

client.login(process.env.TOKEN);
