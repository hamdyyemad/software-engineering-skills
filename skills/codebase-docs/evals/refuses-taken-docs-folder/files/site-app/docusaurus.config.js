// The public help site, built with Docusaurus from docs/.
module.exports = {
  title: "Tasklist Help",
  url: "https://help.tasklist.example",
  baseUrl: "/",
  presets: [["classic", { docs: { sidebarPath: require.resolve("./sidebars.js") } }]],
};
