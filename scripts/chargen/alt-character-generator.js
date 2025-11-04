const MODULE_ID = "hh-sd-alt-chargen";

const FALLBACK_STRINGS = {
  "HH-SD-ALT-CHARGEN.NamePromptTitle": "Choose a Name",
  "HH-SD-ALT-CHARGEN.NamePromptLabel": "Name",
  "HH-SD-ALT-CHARGEN.NamePromptRoll": "Roll Random Name",
  "HH-SD-ALT-CHARGEN.NamePromptConfirm": "OK",
  "HH-SD-ALT-CHARGEN.NamePromptAncestryLabel": "Ancestry",
  "HH-SD-ALT-CHARGEN.NamePromptAncestryRoll": "Roll Random Ancestry",
  "HH-SD-ALT-CHARGEN.StatResultPending": "—",
  "HH-SD-ALT-CHARGEN.RolledLabel": "Rolled",
  "HH-SD-ALT-CHARGEN.RollAllButton": "Roll All!",
  "HH-SD-ALT-CHARGEN.RollRestButton": "Roll the Rest!",
};

const ABILITY_COLORSETS = {
  str: {
    colorset: "hh-sd-str",
    background: "#7f1d1d",
    edge: "#4a0f0f",
    outline: "#0f0202",
    foreground: "#f9fafb",
  },
  dex: {
    colorset: "hh-sd-dex",
    background: "#047857",
    edge: "#065f46",
    outline: "#022c22",
    foreground: "#ecfdf5",
  },
  con: {
    colorset: "hh-sd-con",
    background: "#92400e",
    edge: "#7c2d12",
    outline: "#431407",
    foreground: "#fffbeb",
  },
  int: {
    colorset: "hh-sd-int",
    background: "#1d4ed8",
    edge: "#1e3a8a",
    outline: "#0f172a",
    foreground: "#eff6ff",
  },
  wis: {
    colorset: "hh-sd-wis",
    background: "#facc15",
    edge: "#ca8a04",
    outline: "#78350f",
    foreground: "#1f2937",
  },
  cha: {
    colorset: "hh-sd-cha",
    background: "#a21caf",
    edge: "#86198f",
    outline: "#581c87",
    foreground: "#fdf2f8",
  },
};

const STEP_METADATA = [
  {
    key: "randomize-ancestry",
    title: "HH-SD-ALT-CHARGEN.StepTitleAncestry",
    description: "HH-SD-ALT-CHARGEN.StepDescriptionAncestry",
  },
  {
    key: "randomize-class",
    title: "HH-SD-ALT-CHARGEN.StepTitleClass",
    description: "HH-SD-ALT-CHARGEN.StepDescriptionClass",
  },
  {
    key: "randomize-background",
    title: "HH-SD-ALT-CHARGEN.StepTitleBackground",
    description: "HH-SD-ALT-CHARGEN.StepDescriptionBackground",
  },
  {
    key: "randomize-alignment",
    title: "HH-SD-ALT-CHARGEN.StepTitleAlignment",
    description: "HH-SD-ALT-CHARGEN.StepDescriptionAlignment",
  },
  {
    key: "randomize-deity",
    title: "HH-SD-ALT-CHARGEN.StepTitleDeity",
    description: "HH-SD-ALT-CHARGEN.StepDescriptionDeity",
  },
  {
    key: "randomize-stats",
    title: "HH-SD-ALT-CHARGEN.StepTitleStats",
    description: "HH-SD-ALT-CHARGEN.StepDescriptionStats",
  },
  {
    key: "randomize-gold",
    title: "HH-SD-ALT-CHARGEN.StepTitleGold",
    description: "HH-SD-ALT-CHARGEN.StepDescriptionGold",
  },
  {
    key: "randomize-gear",
    title: "HH-SD-ALT-CHARGEN.StepTitleGear",
    description: "HH-SD-ALT-CHARGEN.StepDescriptionGear",
  },
  {
    key: "randomize-name",
    title: "HH-SD-ALT-CHARGEN.StepTitleName",
    description: "HH-SD-ALT-CHARGEN.StepDescriptionName",
  },
];

const STEP_EXECUTORS = {
  "randomize-ancestry": "_randomizeAncestry",
  "randomize-class": "_randomizeClass",
  "randomize-background": "_randomizeBackground",
  "randomize-alignment": "_randomizeAlignment",
  "randomize-deity": "_randomizeDeity",
  "randomize-gold": "_randomizeGold",
  "randomize-gear": "_randomizeGear",
  "randomize-name": "_randomizeName",
};

let diceColorsRegistered = false;

function localizeWithFallback(key) {
  const localized = game.i18n.localize(key);
  if (localized !== key) return localized;
  return FALLBACK_STRINGS[key] ?? localized;
}

function isDiceSoNiceAvailable() {
  return game.modules.get("dice-so-nice")?.active && game.dice3d;
}

function registerDiceSoNiceColorsets() {
  if (diceColorsRegistered || !isDiceSoNiceAvailable()) return;
  const category = "HH SD Alt Chargen";

  for (const [ability, config] of Object.entries(ABILITY_COLORSETS)) {
    const localizationKey = CONFIG.SHADOWDARK?.ABILITIES_LONG?.[ability];
    const description = localizationKey
      ? `${game.i18n.localize(localizationKey)} (HH)`
      : `${ability.toUpperCase()} (HH)`;
    game.dice3d.addColorset({
      category,
      description,
      name: config.colorset,
      foreground: config.foreground,
      background: config.background,
      outline: config.outline,
      edge: config.edge,
      material: "glass",
      texture: "none",
      font: "Foundry",
      visibility: "all",
    });
  }

  diceColorsRegistered = true;
}

async function showDice(roll, { flavor, colorset, broadcast = false } = {}) {
  if (isDiceSoNiceAvailable()) {
    if (colorset) {
      for (const die of roll.dice) {
        die.options ??= {};
        die.options.colorset = colorset;
      }
    }
    await game.dice3d.showForRoll(roll, game.user, true);
  } else if (broadcast && flavor) {
    await roll.toMessage({ flavor });
  }
}

function stripHtml(html) {
  if (!html) return "";
  const container = document.createElement("div");
  container.innerHTML = html;
  return container.textContent?.trim() ?? "";
}

async function randomizeNameSafe({ assign = true } = {}) {
  if (!this.ancestry) {
    return ui.notifications.warn(
      game.i18n.localize(
        "SHADOWDARK.apps.character-generator.error.no_ancestry_for_name"
      ),
      { permanent: false }
    );
  }

  const table = await fromUuid(this.ancestry.system.nameTable);
  if (!table) {
    const fallbackName = `Unnamed ${this.ancestry.name}`;
    if (assign) this.formData.actor.name = fallbackName;
    return fallbackName;
  }

  const draw = await table.draw({ displayChat: false });
  const result = draw?.results?.[0];
  let fallback = "";
  if (typeof result?.getHTML === "function") {
    const html = await result.getHTML({ async: true });
    fallback = stripHtml(html);
  }
  const resolvedName =
    result?.text ?? result?.name ?? result?.document?.name ?? fallback ?? "";

  const finalName = resolvedName || `Unnamed ${this.ancestry.name}`;
  if (assign) {
    this.formData.actor.name = finalName;
  }
  return finalName;
}

function buildChatSummary(abilityKeys, resultsByAbility) {
  const rows = abilityKeys
    .map((key) => {
      const entry = resultsByAbility[key];
      const localizationKey = CONFIG.SHADOWDARK.ABILITIES_LONG?.[key];
      const label = localizationKey
        ? game.i18n.localize(localizationKey)
        : key.toUpperCase();
      const value =
        entry?.total !== undefined && entry?.total !== null
          ? entry.total
          : "&hellip;";
      return `
        <li>
          <span class="label">${label}</span>
          <span class="separator">:</span>
          <span class="value">${value}</span>
        </li>
      `;
    })
    .join("");
  const headerLabel = game.i18n.localize(
    "SHADOWDARK.sheet.abilities.stats"
  );
  return `
    <div class="shadowdark hh-sd-chat-summary">
      <div class="SD-box light">
        <div class="header light">
          <label>${headerLabel}</label>
          <span></span>
        </div>
        <div class="content">
          <ul class="hh-sd-chat-list">
            ${rows}
          </ul>
        </div>
      </div>
    </div>
  `;
}

async function andWait(promptOptions, stepCallback) {
  return await new Promise((resolve) => {
    let finished = false;
    const finish = async (shouldExecute) => {
      if (finished) return;
      finished = true;
      try {
        if (shouldExecute) await stepCallback();
      } finally {
        resolve();
      }
    };

    const title = game.i18n.localize(promptOptions.title ?? "");
    const description = game.i18n.localize(promptOptions.description ?? "");
    const content = `
      <div class="hh-sd-alt-chargen-dialog">
        <div class="flavor">${title}</div>
        <div class="body"><p>${description}</p></div>
      </div>
    `;

    const DialogV2 = foundry.applications?.api?.DialogV2;
    if (DialogV2) {
      DialogV2.confirm({
        window: { title },
        content,
        rejectClose: false,
        ok: {
          icon: "fas fa-dice-d20",
          label: game.i18n.localize("HH-SD-ALT-CHARGEN.RollButton"),
          callback: async () => finish(true),
        },
        cancel: {
          icon: "fas fa-times",
          label: game.i18n.localize("HH-SD-ALT-CHARGEN.SkipButton"),
          callback: () => finish(false),
        },
      })
        .then((result) => {
          if (!finished) finish(Boolean(result));
        })
        .catch(() => {
          if (!finished) finish(false);
        });
      return;
    }

    new Dialog(
      {
        title,
        content,
        buttons: {
          roll: {
            icon: "<i class='fas fa-dice-d20'></i>",
            label: game.i18n.localize("HH-SD-ALT-CHARGEN.RollButton"),
            callback: () => finish(true),
          },
          cancel: {
            icon: "<i class='fas fa-times'></i>",
            label: game.i18n.localize("HH-SD-ALT-CHARGEN.SkipButton"),
            callback: () => finish(false),
          },
        },
        default: "roll",
        close: () => finish(false),
      },
      { classes: ["hh-sd-alt-chargen-dialog"] }
    ).render(true);
  });
}

export function initializeAltCharacterGenerator() {
  const baseGenerator =
    foundry.utils.getProperty(globalThis, "shadowdark.apps.CharacterGeneratorSD");

  if (!baseGenerator) {
    console.warn(
      `${MODULE_ID} | Shadowdark CharacterGeneratorSD not found; skipping alt generator registration.`
    );
    return null;
  }

  class AltCharacterGeneratorSD extends baseGenerator {
    constructor(actorUid = null) {
      super(actorUid);

      this.formData.level0 = false;
      if (this.formData?.actor?.system?.level) {
        this.formData.actor.system.level.value = 1;
      }
    }

    activateListeners(html) {
      super.activateListeners(html);
      this._disableAncestryRandomizer(html);
    }

    _disableAncestryRandomizer(html) {
      if (!this.ancestry) return;
      const button = html.find(
        "a[name='randomize-ancestry'][data-action='cg-click']"
      );
      if (!button.length) return;
      button.addClass("hh-sd-dice-disabled");
      button.off("click");
      button.removeAttr("data-action");
      button.attr("aria-disabled", "true");
    }

    async _randomizeHandler(event) {
      const eventStr = event?.target?.name ?? "randomize-all";
      const tasks = this._getRandomizationTasks(eventStr);
      const steps = STEP_METADATA.filter((step) => tasks[step.key]);

      for (const step of steps) {
        if (step.key === "randomize-stats") {
          await this._randomizeStats();
          continue;
        }

        if (step.key === "randomize-stats") {
          await this._randomizeStats();
          continue;
        }

        if (step.key === "randomize-name") {
          await this._randomizeName();
          continue;
        }

        await andWait(
          {
            title: step.title,
            description: step.description,
          },
          async () => {
            const methodName = STEP_EXECUTORS[step.key];
            if (!methodName) return;
            let original =
              typeof this[methodName] === "function"
                ? this[methodName]
                : null;
            if (
              !original &&
              typeof baseGenerator.prototype[methodName] === "function"
            ) {
              original = baseGenerator.prototype[methodName];
            }
            if (typeof original === "function") {
              await original.call(this);
            }
          }
        );
      }

      shadowdark.utils.diceSound();
      this.render();
    }

    async _randomizeStats() {
      registerDiceSoNiceColorsets();

      const abilityKeys = CONFIG.SHADOWDARK.ABILITY_KEYS;
      const abilityLabels = abilityKeys.reduce((acc, key) => {
        const localizationKey = CONFIG.SHADOWDARK.ABILITIES_LONG?.[key];
        acc[key] = localizationKey
          ? game.i18n.localize(localizationKey)
          : key.toUpperCase();
        return acc;
      }, {});
      const results = [];
      const flavorAll = game.i18n.localize(
        "HH-SD-ALT-CHARGEN.RollFlavorAbilities"
      );
      const resultsByAbility = abilityKeys.reduce((acc, key) => {
        acc[key] = null;
        return acc;
      }, {});

      const playerAlias = game.user?.name || game.i18n.localize("Player");
      const chatMessage = await ChatMessage.create({
        speaker: { alias: playerAlias },
        flavor: flavorAll,
        content: buildChatSummary(abilityKeys, resultsByAbility),
      });

      const rolledKeys = new Set();
      const pendingLabel = localizeWithFallback(
        "HH-SD-ALT-CHARGEN.StatResultPending"
      );
      const rollLabel = game.i18n.localize("HH-SD-ALT-CHARGEN.RollButton");
      const rolledLabel = localizeWithFallback(
        "HH-SD-ALT-CHARGEN.RolledLabel"
      );

      const rollAbility = async (key) => {
        if (rolledKeys.has(key)) {
          const existing = results.find((entry) => entry.ability === key);
          return existing ?? null;
        }

        const roll = await new Roll("3d6").evaluate({ async: true });
        const abilityLabel = abilityLabels[key];
        const flavor = game.i18n.format(
          "HH-SD-ALT-CHARGEN.RollFlavorAbility",
          { ability: abilityLabel }
        );
        roll.options.flavor = flavor;

        const colorset = ABILITY_COLORSETS[key]?.colorset;
        await showDice(roll, {
          flavor,
          colorset,
          broadcast: !isDiceSoNiceAvailable(),
        });

        this.formData.actor.system.abilities[key].base = roll.total;
        const entry = {
          ability: key,
          label: abilityLabel,
          total: roll.total,
          roll,
        };
        results.push(entry);
        rolledKeys.add(key);
        resultsByAbility[key] = { label: abilityLabel, total: roll.total };
        await chatMessage.update({
          content: buildChatSummary(abilityKeys, resultsByAbility),
        });
        return entry;
      };

      const buildAbilityRows = () =>
        abilityKeys
          .map((key) => {
            const label = abilityLabels[key];
            return `
              <div class="hh-sd-alt-roller-row" data-ability="${key}">
                <span class="label">${label}</span>
                <span class="result" data-result="${key}">${pendingLabel}</span>
                <button type="button" class="roll-btn" data-action="roll-ability" data-ability="${key}">
                  ${rollLabel}
                </button>
              </div>
            `;
          })
          .join("");

      const content = `
        <div class="hh-sd-alt-ability-roller">
          ${buildAbilityRows()}
          <div class="footer">
            <button type="button" class="roll-all-btn" data-action="roll-all">
              ${localizeWithFallback("HH-SD-ALT-CHARGEN.RollAllButton")}
            </button>
          </div>
        </div>
      `;

      let dialogHtml = null;

      const updateRollAllButton = () => {
        if (!dialogHtml) return;
        const button = dialogHtml[0]?.querySelector("[data-action='roll-all']");
        if (!button) return;
        const remaining = abilityKeys.length - rolledKeys.size;
        button.disabled = remaining === 0;
        const labelKey =
          remaining === abilityKeys.length
            ? "HH-SD-ALT-CHARGEN.RollAllButton"
            : "HH-SD-ALT-CHARGEN.RollRestButton";
        button.textContent = localizeWithFallback(labelKey);
      };

      const markRolled = (key, total) => {
        if (!dialogHtml) return;
        const row = dialogHtml[0]?.querySelector(`[data-ability='${key}']`);
        if (!row) return;
        const resultEl = row.querySelector(`[data-result='${key}']`);
        if (resultEl) resultEl.textContent = total;
        const button = row.querySelector("[data-action='roll-ability']");
        if (button) {
          button.textContent = rolledLabel;
          button.disabled = true;
          button.classList.add("is-rolled");
        }
      };

      const rollRemaining = async (updateUI) => {
        for (const key of abilityKeys) {
          if (!rolledKeys.has(key)) {
            const entry = await rollAbility(key);
            if (updateUI && entry) {
              markRolled(key, entry.total);
            }
          }
        }
        if (updateUI) updateRollAllButton();
      };

      let isFinalizing = false;

      await new Promise((resolve) => {
        const dialog = new Dialog(
          {
            title: flavorAll,
            content,
            buttons: {},
            close: async () => {
              if (!isFinalizing && rolledKeys.size < abilityKeys.length) {
                await rollRemaining(false);
              }
              resolve(results);
            },
          },
          { classes: ["hh-sd-alt-ability-dialog"] }
        );

        const renderHandler = (app, html) => {
          if (app !== dialog) return;
          Hooks.off("renderDialog", renderHandler);
          dialogHtml = html;
          updateRollAllButton();

          html.on("click", "[data-action='roll-ability']", async (event) => {
            event.preventDefault();
            const target = event.currentTarget;
            const key = target?.dataset?.ability;
            if (!key || rolledKeys.has(key)) return;
          const entry = await rollAbility(key);
          if (entry) {
            markRolled(key, entry.total);
          }
            updateRollAllButton();
            if (rolledKeys.size === abilityKeys.length) {
              isFinalizing = true;
              dialog.close({ force: true });
            }
          });

          html.on("click", "[data-action='roll-all']", async (event) => {
            event.preventDefault();
            const button = event.currentTarget;
            button.disabled = true;
            await rollRemaining(true);
            if (rolledKeys.size === abilityKeys.length) {
              isFinalizing = true;
              dialog.close({ force: true });
            } else {
              updateRollAllButton();
            }
          });
        };

        Hooks.on("renderDialog", renderHandler);
        dialog.render(true);
      });

      results.sort(
        (a, b) => abilityKeys.indexOf(a.ability) - abilityKeys.indexOf(b.ability)
      );

      this._calculateModifiers();

      Hooks.callAll(`${MODULE_ID}.randomizeStats`, { generator: this, results });
      return results;
    }

    async _randomizeGear() {
      const table = await fromUuid(this.LEVEL_ZERO_GEAR_TABLE_UUID);
      if (!table) return;

      try {
        const draw = await table.draw({ displayChat: false });
        const results = draw?.results ?? [];
        this.formData.gearSelected = (
          await shadowdark.utils.getItemsFromRollResults(results)
        ).sort((a, b) => a.name.localeCompare(b.name));
      } catch (error) {
        const logger = shadowdark?.error ?? console.error;
        logger(error);
      }
    }

    async _randomizeName() {
      const currentNameRaw = this.formData.actor.name;
      const currentName =
        typeof currentNameRaw === "string" ? currentNameRaw.trim() : "";
      const ancestryName = this.ancestry?.name ?? "";
      let inputEl = null;
      let resolved = false;
      const finish = (value) => {
        if (resolved) return;
        resolved = true;
        return value;
      };

      const title = localizeWithFallback("HH-SD-ALT-CHARGEN.NamePromptTitle");
      const label = localizeWithFallback("HH-SD-ALT-CHARGEN.NamePromptLabel");
      const rollLabel = localizeWithFallback(
        "HH-SD-ALT-CHARGEN.NamePromptRoll"
      );
      const confirmLabel = localizeWithFallback(
        "HH-SD-ALT-CHARGEN.NamePromptConfirm"
      );
      const escapedName =
        typeof currentName === "string"
          ? foundry.utils?.escapeHTML?.(currentName) ?? currentName
          : "";
      const escapedAncestry =
        ancestryName ? foundry.utils?.escapeHTML?.(ancestryName) ?? ancestryName : "";

      const ancestryLabel = localizeWithFallback(
        "HH-SD-ALT-CHARGEN.NamePromptAncestryLabel"
      );
      const rollAncestryLabel = localizeWithFallback(
        "HH-SD-ALT-CHARGEN.NamePromptAncestryRoll"
      );

      const content = `
        <div class="shadowdark hh-sd-alt-dialog">
          <div class="SD-box light">
            <div class="header light">
              <label>${ancestryLabel}</label>
              <span></span>
            </div>
            <div class="content">
              <div class="hh-sd-alt-dialog-field">
                <input
                  id="hh-sd-alt-ancestry-input"
                  name="hh-sd-alt-ancestry-input"
                  type="text"
                  value="${escapedAncestry}"
                  readonly
                />
            <button type="button" data-action="roll-ancestry"${ancestryName ? " disabled" : ""}>${rollAncestryLabel}</button>
              </div>
            </div>
          </div>
          <div class="SD-box light">
            <div class="header light">
              <label>${label}</label>
              <span></span>
            </div>
            <div class="content">
              <div class="hh-sd-alt-dialog-field">
                <input
                  id="hh-sd-alt-name-input"
                  name="hh-sd-alt-name-input"
                  type="text"
                  value="${escapedName}"
                  autocomplete="off"
                  autocapitalize="off"
                  spellcheck="false"
                  data-1p-ignore="true"
                  data-lpignore="true"
                  data-form-type="other"
                />
                <button type="button" data-action="roll-random"${ancestryName ? "" : " disabled"}>${rollLabel}</button>
              </div>
            </div>
          </div>
        </div>
      `;

      await new Promise((resolve) => {
        const dialog = new Dialog(
          {
            title,
            content,
            buttons: {
              confirm: {
                label: confirmLabel,
                callback: async () => {
                  const value = inputEl?.value?.trim?.();
                  if (value) {
                    this.formData.actor.name = value;
                    resolve(finish(value));
                    return;
                  }
                  const rolled = await randomizeNameSafe.call(this, {
                    assign: true,
                  });
                  resolve(finish(rolled));
                },
              },
            },
            default: "confirm",
            close: () => resolve(finish(null)),
          },
          { classes: ["hh-sd-alt-name-dialog-wrapper"] }
        );

        const renderHandler = (app, html) => {
          if (app !== dialog) return;
          Hooks.off("renderDialog", renderHandler);
          const ancestryInput = html[0]?.querySelector(
            "#hh-sd-alt-ancestry-input"
          );
          inputEl = html[0]?.querySelector("#hh-sd-alt-name-input");

          const ancestryButton = html[0]?.querySelector(
            "[data-action='roll-ancestry']"
          );

          const updateButtonStates = () => {
            const rollButton = html[0]?.querySelector(
              "[data-action='roll-random']"
            );
            if (rollButton) {
              rollButton.disabled = !(
                ancestryInput?.value && ancestryInput.value.trim().length
              );
            }
            if (ancestryButton) {
              ancestryButton.disabled =
                ancestryInput?.value && ancestryInput.value.trim().length > 0;
            }
          };

          if (ancestryInput) {
            ancestryInput.value = ancestryName;
          }
          if (inputEl) {
            inputEl.value = currentName;
            inputEl.focus();
            inputEl.select();
          }
          updateButtonStates();
          html.on("click", "[data-action='roll-ancestry']", async (event) => {
            event.preventDefault();
            await this._randomizeAncestry();
            const newName = this.ancestry?.name ?? "";
            if (ancestryInput) {
              ancestryInput.value = newName;
            }
            updateButtonStates();
            this.render(false);
            if (inputEl) {
              inputEl.focus();
              inputEl.select();
            }
          });

          html.on("click", "[data-action='roll-random']", async (event) => {
            event.preventDefault();
            const target = event.currentTarget;
            if (target?.disabled) return;
            const randomName = await randomizeNameSafe.call(this, {
              assign: false,
            });
            if (inputEl && typeof randomName === "string") {
              inputEl.value = randomName;
              inputEl.focus();
              inputEl.select();
            }
          });
        };

        Hooks.on("renderDialog", renderHandler);
        dialog.render(true);
      });
    }

    async _roll(formula) {
      const roll = await new Roll(formula).evaluate();
      await showDice(roll);
      return roll.total;
    }
  }

  const api = {
    AltCharacterGeneratorSD,
    launch(actorUid = null, renderOptions = { render: true }) {
      const generator = new AltCharacterGeneratorSD(actorUid);
      if (renderOptions?.render !== false) {
        generator.render(true);
      }
      return generator;
    },
  };

  game.hhSdAltChargen = api;
  const moduleInstance = game.modules.get(MODULE_ID);
  if (moduleInstance) {
    moduleInstance.api ??= {};
    moduleInstance.api.launch = api.launch;
    moduleInstance.api.AltCharacterGeneratorSD = AltCharacterGeneratorSD;
  }

  if (
    baseGenerator?.prototype &&
    typeof baseGenerator.prototype._randomizeName === "function"
  ) {
    baseGenerator.prototype._randomizeName = randomizeNameSafe;
  }

  return api;
}
