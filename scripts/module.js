import { initializeAltCharacterGenerator } from "./chargen/alt-character-generator.js";

const MODULE_ID = "hh-sd-alt-chargen";

Hooks.once("init", () => {
  console.log(`${MODULE_ID} | Initialising HH SD Alt Chargen module`);
});

Hooks.once("ready", () => {
  if (game.system?.id !== "shadowdark") {
    const message =
      "HH SD Alt Chargen targets the Shadowdark RPG system. Some features may not behave as expected outside that system.";
    ui.notifications?.warn?.(message);
    console.warn(`${MODULE_ID} | ${message}`);
    return;
  }

  const api = initializeAltCharacterGenerator();
  if (api) {
    console.log(
      `${MODULE_ID} | Alt character generator registered; use game.modules.get("${MODULE_ID}").api.launch() to open it.`
    );
  }

  console.log(`${MODULE_ID} | Ready`);
});
