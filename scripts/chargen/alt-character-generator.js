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

function escapeText(value) {
  if (value === null || value === undefined) return "";
  const text = String(value);
  return foundry.utils?.escapeHTML?.(text) ?? text;
}

function resolveDocumentName(collection, uuid) {
  if (!uuid || !collection) return "";
  const entries = collection instanceof Set
    ? Array.from(collection)
    : Array.isArray(collection)
    ? collection
    : typeof collection === "object"
    ? Object.values(collection)
    : [];
  const match = entries.find((entry) => {
    const entryUuid = entry?.uuid ?? entry?._id ?? entry?.id;
    return entryUuid === uuid;
  });
  return match?.name ?? "";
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
    static get defaultOptions() {
      return foundry.utils.mergeObject(
        super.defaultOptions,
        {
          width: 960,
          height: 720,
        },
        { inplace: false }
      );
    }

    constructor(actorUid = null) {
      super(actorUid);

      this.formData.level0 = false;
      if (this.formData?.actor?.system?.level) {
        this.formData.actor.system.level.value = 1;
      }

      this._summaryMessageId = null;
      this._summaryActive = false;
      this._statsRolled = false;
      this._levelLocked = false;
      this._gearRolled = false;
      this._goldRolled = false;
      this._classRolled = false;
      this._backgroundRolled = false;
      this._completed = false;
      this._aborted = false;
      this._backgroundNameCache = "";
      this._classNameCache = "";
      this._deityNameCache = "";
    }

    activateListeners(html) {
      super.activateListeners(html);
      this._disableAncestryRandomizer(html);
      this._updateStatsRandomizer(html);
      this._refreshRandomizerLocks(html);
      this._updateClassBackgroundControls(html);
      this._updateCreateButton(html);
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

    _refreshRandomizerLocks(html = this.element) {
      if (this._backgroundRolled) {
        this._disableRandomizerButton("randomize-background", html);
      }
      if (this._classRolled) {
        this._disableRandomizerButton("randomize-class", html);
      }
      if (this._gearRolled) {
        this._disableRandomizerButton("randomize-gear", html);
      }
      if (this._goldRolled) {
        this._disableRandomizerButton("randomize-gold", html);
      }
    }

    _disableRandomizerButton(name, html = this.element) {
      if (!name || !html?.find) return;
      const button = html.find(
        `a[name='${name}'][data-action='cg-click']`
      );
      if (!button?.length) return;
      button.addClass("hh-sd-dice-disabled");
      button.off("click");
      button.removeAttr("data-action");
      button.attr("aria-disabled", "true");
    }

    async _randomizeHandler(event) {
      const eventStr = event?.target?.name ?? "randomize-all";
      const tasks = this._getRandomizationTasks(eventStr);
      const steps = STEP_METADATA.filter((step) => tasks[step.key]);
      const autoMode = eventStr === "randomize-all";

      this._ensureLevelLocked();

      for (const step of steps) {
        if (step.key === "randomize-stats") {
          await this._randomizeStats({ auto: autoMode });
          continue;
        }

        if (step.key === "randomize-name") {
          await this._randomizeName({ auto: autoMode });
          continue;
        }

        if (step.key === "randomize-gear" && !this.formData.level0) {
          continue;
        }

        if (step.key === "randomize-gold" && this.formData.level0) {
          continue;
        }

        const methodName = STEP_EXECUTORS[step.key];
        let handler =
          typeof this[methodName] === "function" ? this[methodName] : null;
        if (
          !handler &&
          typeof baseGenerator.prototype[methodName] === "function"
        ) {
          handler = baseGenerator.prototype[methodName];
        }
        if (typeof handler !== "function") continue;

        await handler.call(this);

        if (step.key === "randomize-background") {
          this._backgroundRolled = true;
        } else if (step.key === "randomize-class") {
          this._classRolled = true;
        } else if (step.key === "randomize-gear") {
          this._gearRolled = true;
        } else if (step.key === "randomize-gold") {
          this._goldRolled = true;
        }
      }

      this._refreshRandomizerLocks(this.element);
      this._updateCreateButton(this.element);

      shadowdark.utils.diceSound();
      this.render();
    }

    async _randomizeStats({ auto = false } = {}) {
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
      const rolledKeys = new Set();
      const pendingLabel = localizeWithFallback(
        "HH-SD-ALT-CHARGEN.StatResultPending"
      );
      const rollLabel = localizeWithFallback("HH-SD-ALT-CHARGEN.RollButton");
      const rolledLabel = localizeWithFallback(
        "HH-SD-ALT-CHARGEN.RolledLabel"
      );
      const rollAllLabel = localizeWithFallback(
        "HH-SD-ALT-CHARGEN.RollAllButton"
      );
      const rollRestLabel = localizeWithFallback(
        "HH-SD-ALT-CHARGEN.RollRestButton"
      );
      const title = localizeWithFallback(
        "HH-SD-ALT-CHARGEN.RollFlavorAbilities"
      );

      const rollAbilityCore = async (key) => {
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
        return {
          ability: key,
          label: abilityLabel,
          total: roll.total,
          roll,
        };
      };

      if (auto) {
        for (const key of abilityKeys) {
          const entry = await rollAbilityCore(key);
          results.push(entry);
        }

        this._calculateModifiers();

        Hooks.callAll(`${MODULE_ID}.randomizeStats`, { generator: this, results });
        this._statsRolled = true;
        this._summaryActive = true;
        this._aborted = false;
        await this._syncChatSummary(true);
        this._updateStatsRandomizer(this.element);
        this._updateCreateButton(this.element);
        return results;
      }

      const rollAbility = async (key) => {
        if (rolledKeys.has(key)) {
          const existing = results.find((entry) => entry.ability === key);
          return existing ?? null;
        }

        const entry = await rollAbilityCore(key);
        results.push(entry);
        rolledKeys.add(key);

        this._calculateModifiers();
        this._summaryActive = true;
        await this._syncChatSummary(true);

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
              ${rollAllLabel}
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
        button.textContent =
          remaining === abilityKeys.length ? rollAllLabel : rollRestLabel;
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
            title,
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
      this._statsRolled = true;
      this._summaryActive = true;
      this._aborted = false;
      await this._syncChatSummary(true);
      this._updateStatsRandomizer(this.element);
      this._updateCreateButton(this.element);
      return results;
    }

    async _randomizeName({ auto = false } = {}) {
      if (auto) {
        const rolled = await randomizeNameSafe.call(this, { assign: true });
        if (typeof rolled === "string" && rolled.length) {
          this.formData.actor.name = rolled;
        }
        this._summaryActive = true;
        this._aborted = false;
        await this._syncChatSummary(true);
        this._updateCreateButton(this.element);
        return rolled;
      }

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
                    this._summaryActive = true;
                    this._aborted = false;
                    await this._syncChatSummary(true);
                    this._updateCreateButton(this.element);
                    resolve(finish(value));
                    return;
                  }
                  const rolled = await randomizeNameSafe.call(this, {
                    assign: true,
                  });
                  this._summaryActive = true;
                  this._aborted = false;
                  await this._syncChatSummary(true);
                  this._updateCreateButton(this.element);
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

    async _render(force, options) {
      const rendered = await super._render(force, options);
      this._updateStatsRandomizer(this.element);
      this._refreshRandomizerLocks(this.element);
      if (this._levelLocked) {
        this._lockLevelSelect(this.element);
      }
      this._updateClassBackgroundControls(this.element);
      this._updateCreateButton(this.element);
      await this._syncChatSummary();
      return rendered;
    }

    async _randomizeAncestry() {
      const original = baseGenerator.prototype._randomizeAncestry;
      if (typeof original === "function") {
        await original.call(this);
      }
      this._disableAncestryRandomizer(this.element);
      this._summaryActive = true;
      this._aborted = false;
      await this._syncChatSummary(true);
      this._updateCreateButton(this.element);
    }

    async _randomizeAlignment() {
      const original = baseGenerator.prototype._randomizeAlignment;
      if (typeof original === "function") {
        await original.call(this);
      }
      this._summaryActive = true;
      this._aborted = false;
      await this._syncChatSummary(true);
      this._updateCreateButton(this.element);
    }

    async _randomizeBackground() {
      const original = baseGenerator.prototype._randomizeBackground;
      if (typeof original === "function") {
        await original.call(this);
      }
      this._backgroundRolled = true;
      const backgroundDoc = this._findDocumentByUuid(
        this.formData.backgrounds,
        this.formData.actor.system.background
      );
      this._backgroundNameCache = backgroundDoc?.name ?? this._backgroundNameCache;
      this._summaryActive = true;
      this._aborted = false;
      await this._syncChatSummary(true);
      this._refreshRandomizerLocks(this.element);
      this._updateClassBackgroundControls(this.element);
      this._updateCreateButton(this.element);
    }

    async _randomizeClass() {
      const original = baseGenerator.prototype._randomizeClass;
      if (typeof original === "function") {
        await original.call(this);
      }
      this._classRolled = true;
      const classDoc =
        this._findDocumentByUuid(
          this.formData.classes,
          this.formData.actor.system.class
        ) ?? this.formData.level0Class;
      this._classNameCache = classDoc?.name ?? this._classNameCache;
      this._summaryActive = true;
      this._aborted = false;
      await this._syncChatSummary(true);
      this._refreshRandomizerLocks(this.element);
      this._updateClassBackgroundControls(this.element);
      this._updateCreateButton(this.element);
    }

    async _randomizeDeity() {
      const original = baseGenerator.prototype._randomizeDeity;
      if (typeof original === "function") {
        await original.call(this);
      }
      const deityDoc = this._findDocumentByUuid(
        this.formData.deities,
        this.formData.actor.system.deity
      );
      this._deityNameCache = deityDoc?.name ?? this._deityNameCache;
      this._summaryActive = true;
      this._aborted = false;
      await this._syncChatSummary(true);
      this._updateCreateButton(this.element);
    }

    async _randomizeGear() {
      const original = baseGenerator.prototype._randomizeGear;
      if (typeof original === "function") {
        await original.call(this);
      }
      this._summaryActive = true;
      this._aborted = false;
      await this._syncChatSummary(true);
      this._gearRolled = true;
      this._refreshRandomizerLocks(this.element);
      this._updateCreateButton(this.element);
    }

    async _randomizeGold() {
      const original = baseGenerator.prototype._randomizeGold;
      if (typeof original === "function") {
        await original.call(this);
      }
      this._summaryActive = true;
      this._aborted = false;
      await this._syncChatSummary(true);
      this._goldRolled = true;
      this._refreshRandomizerLocks(this.element);
      this._updateCreateButton(this.element);
    }

    async _loadAncestry(uuid, randomize) {
      const original = baseGenerator.prototype._loadAncestry;
      if (typeof original === "function") {
        await original.call(this, uuid, randomize);
      }
      this._disableAncestryRandomizer(this.element);
      const userSelection = uuid && randomize !== true;
      if (userSelection) this._summaryActive = true;
      await this._syncChatSummary(userSelection ? true : this._summaryActive);
    }

    async _loadClass(uuid, randomize) {
      const original = baseGenerator.prototype._loadClass;
      if (typeof original === "function") {
        await original.call(this, uuid, randomize);
      }
      const userSelection = uuid && randomize !== true;
      if (userSelection) this._summaryActive = true;
      await this._syncChatSummary(userSelection ? true : this._summaryActive);
    }

    async _loadPatron(uuid, randomize) {
      const original = baseGenerator.prototype._loadPatron;
      if (typeof original === "function") {
        await original.call(this, uuid, randomize);
      }
      const userSelection = uuid && randomize !== true;
      if (userSelection) this._summaryActive = true;
      await this._syncChatSummary(userSelection ? true : this._summaryActive);
    }

    async _updateObject(event, data) {
      const targetName = event?.target?.name ?? "";
      const isLevelToggle = targetName === "level0";
      const shouldActivateSummary =
        typeof targetName === "string" &&
        (targetName.startsWith("actor.") ||
          targetName === "level0" ||
          targetName === "ancestryTalents.selected" ||
          targetName === "classTalents.selected");

      if (shouldActivateSummary && !isLevelToggle) {
        this._summaryActive = true;
        this._aborted = false;
      }

      await super._updateObject(event, data);

      if (isLevelToggle) {
        this._gearRolled = false;
        this._goldRolled = false;
        this._classRolled = false;
        this._backgroundRolled = false;
        this._aborted = false;
      }

      if (isLevelToggle && !this.formData.level0) {
        this.formData.gearSelected = [];
      }

      if (targetName === "actor.system.background") {
        const doc = this._findDocumentByUuid(
          this.formData.backgrounds,
          this.formData.actor.system.background
        );
        if (doc?.name) this._backgroundNameCache = doc.name;
      }

      if (targetName === "actor.system.class") {
        const doc =
          this._findDocumentByUuid(
            this.formData.classes,
            this.formData.actor.system.class
          ) ?? this.formData.level0Class;
        if (doc?.name) this._classNameCache = doc.name;
      }

      if (targetName === "actor.system.deity") {
        const doc = this._findDocumentByUuid(
          this.formData.deities,
          this.formData.actor.system.deity
        );
        if (doc?.name) this._deityNameCache = doc.name;
      }

      if (shouldActivateSummary && !isLevelToggle) {
        await this._syncChatSummary(true);
      }

      this._updateStatsRandomizer(this.element);
      this._refreshRandomizerLocks(this.element);
      if (this._levelLocked) {
        this._lockLevelSelect(this.element);
      }
      this._updateClassBackgroundControls(this.element);
      this._updateCreateButton(this.element);
    }

    _buildSummaryCard() {
      const sections = [];

      const nameLabel = this._localizeOrFallback(
        "SHADOWDARK.sheet.player.name.label",
        localizeWithFallback("HH-SD-ALT-CHARGEN.NamePromptLabel")
      );
      const nameValue = this.formData.actor.name?.trim() || "—";
      sections.push(
        this._renderSummarySection(
          nameLabel,
          this._renderSummaryValue(nameValue)
        )
      );

      const ancestryLabel = localizeWithFallback(
        "HH-SD-ALT-CHARGEN.NamePromptAncestryLabel"
      );
      sections.push(
        this._renderSummarySection(
          ancestryLabel,
          this._renderSummaryValue(this._getAncestryName() || "—")
        )
      );

      const classLabel = this._localizeOrFallback(
        "SHADOWDARK.sheet.player.class.label",
        "Class"
      );
      sections.push(
        this._renderSummarySection(
          classLabel,
          this._renderSummaryValue(this._getClassName() || "—")
        )
      );

      const backgroundLabel = this._localizeOrFallback(
        "SHADOWDARK.sheet.player.background.label",
        "Background"
      );
      sections.push(
        this._renderSummarySection(
          backgroundLabel,
          this._renderSummaryValue(this._getBackgroundName() || "—")
        )
      );

      const alignmentLabel = this._localizeOrFallback(
        "SHADOWDARK.sheet.player.alignment.label",
        "Alignment"
      );
      sections.push(
        this._renderSummarySection(
          alignmentLabel,
          this._renderSummaryValue(this._getAlignmentName() || "—")
        )
      );

      const deityLabel = this._localizeOrFallback(
        "SHADOWDARK.sheet.player.deity.label",
        "Deity"
      );
      sections.push(
        this._renderSummarySection(
          deityLabel,
          this._renderSummaryValue(this._getDeityName() || "—")
        )
      );

      const statsLabel = this._localizeOrFallback(
        "SHADOWDARK.sheet.abilities.stats",
        "Ability Scores"
      );
      sections.push(
        this._renderSummarySection(statsLabel, this._renderStatsSummary())
      );

      const gearLabel = this._localizeOrFallback(
        "SHADOWDARK.sheet.player.gear.label",
        "Gear"
      );
      const gearItems = this._getGearItems();
      sections.push(
        this._renderSummarySection(
          gearLabel,
          gearItems.length
            ? this._renderSummaryList(gearItems)
            : this._renderSummaryValue("—")
        )
      );

      const goldLabel = this._localizeOrFallback(
        "SHADOWDARK.sheet.player.currency.label",
        "Currency"
      );
      sections.push(
        this._renderSummarySection(
          goldLabel,
          this._renderSummaryList(this._getCoinLines())
        )
      );

      const classes = ["shadowdark", "hh-sd-chat-summary"];
      if (this._aborted) classes.push("is-aborted");
      return `<div class="${classes.join(" ")}">${sections.join("")}</div>`;
    }

    _renderSummarySection(title, body) {
      return `
        <div class="SD-box light">
          <div class="header light">
            <label>${escapeText(title)}</label>
            <span></span>
          </div>
          <div class="content">${body}</div>
        </div>
      `;
    }

    _renderSummaryValue(value) {
      return `<p class="hh-sd-summary-value">${escapeText(value)}</p>`;
    }

    _renderSummaryList(items) {
      if (!items.length) return this._renderSummaryValue("—");
      const list = items
        .map((item) => `<li>${escapeText(item)}</li>`)
        .join("");
      return `<ul class="hh-sd-summary-list">${list}</ul>`;
    }

    _renderStatsSummary() {
      const abilityKeys = CONFIG.SHADOWDARK.ABILITY_KEYS ?? [];
      const items = abilityKeys
        .map((key) => {
          const ability = this.formData.actor.system.abilities?.[key] ?? {};
          const base = ability.base ?? "—";
          const mod = ability.mod;
          const modText =
            mod !== undefined && mod !== null
              ? ` (${mod >= 0 ? "+" : ""}${mod})`
              : "";
          const label = key.toUpperCase();
          return `
            <div class="ability">
              <span class="label">${escapeText(label)}</span>
              <span class="value">${escapeText(base)}${escapeText(modText)}</span>
            </div>
          `;
        })
        .join("");
      return `<div class="hh-sd-chat-abilities">${items}</div>`;
    }

    _getAncestryName() {
      if (this.ancestry?.name) return this.ancestry.name;
      const ancestryUuid = this.formData.actor.system.ancestry;
      return resolveDocumentName(this.formData.ancestries, ancestryUuid);
    }

    _getClassName() {
      if (this.class?.name) return this.class.name;
      const classUuid = this.formData.actor.system.class;
      let name = resolveDocumentName(this.formData.classes, classUuid);
      if (!name && this.formData.level0Class?.uuid === classUuid) {
        name = this.formData.level0Class.name;
      }
      if (!name) name = this._classNameCache;
      if (!this._classNameCache && name) this._classNameCache = name;
      return name;
    }

    _getBackgroundName() {
      const uuid = this.formData.actor.system.background;
      if (!uuid) return "";
      let name = resolveDocumentName(this.formData.backgrounds, uuid);
      if (!name) name = this._backgroundNameCache;
      if (!this._backgroundNameCache && name) this._backgroundNameCache = name;
      return name;
    }

    _getDeityName() {
      const uuid = this.formData.actor.system.deity;
      if (!uuid) return "";
      let name = resolveDocumentName(this.formData.deities, uuid);
      if (!name) name = this._deityNameCache;
      if (!this._deityNameCache && name) this._deityNameCache = name;
      return name;
    }

    _getAlignmentName() {
      const alignmentKey = this.formData.actor.system.alignment;
      if (!alignmentKey) return "";
      const localizationKey = CONFIG.SHADOWDARK.ALIGNMENTS?.[alignmentKey];
      return localizationKey
        ? game.i18n.localize(localizationKey)
        : alignmentKey;
    }

    _getGearItems() {
      return (this.formData.gearSelected ?? [])
        .map((item) => item?.name)
        .filter(Boolean);
    }

    _getCoinLines() {
      const coins = this.formData.actor.system.coins ?? {};
      return [
        `GP: ${coins.gp ?? 0}`,
        `SP: ${coins.sp ?? 0}`,
        `CP: ${coins.cp ?? 0}`,
      ];
    }

    _localizeOrFallback(key, fallback) {
      if (game.i18n?.has?.(key, { strict: false })) {
        return game.i18n.localize(key);
      }
      return fallback;
    }

    _updateStatsRandomizer(html) {
      const target =
        html?.find?.("a[name='randomize-stats'][data-action='cg-click']") ??
        this.element?.find?.("a[name='randomize-stats'][data-action='cg-click']");
      if (!target?.length) return;

      const shouldDisable = this._shouldDisableStatsRandomizer();
      if (shouldDisable) {
        target.addClass("hh-sd-dice-disabled");
        target.attr("aria-disabled", "true");
      } else {
        target.removeClass("hh-sd-dice-disabled");
        target.removeAttr("aria-disabled");
      }
    }

    _lockLevelSelect(html = this.element) {
      const inputs = html?.find?.("input[name='level0']");
      if (!inputs?.length) return;
      inputs.prop("disabled", true);
      inputs.attr("aria-disabled", "true");
    }

    _ensureLevelLocked() {
      if (this._levelLocked) return;
      this._levelLocked = true;
      this._lockLevelSelect(this.element);
    }

    _updateClassBackgroundControls(html = this.element) {
      if (!html?.find) return;
      const backgroundSelect = html.find("select[name='actor.system.background']");
      if (backgroundSelect?.length) {
        backgroundSelect.prop("disabled", true);
        backgroundSelect.attr("aria-disabled", "true");
      }

      const classSelect = html.find("select[name='actor.system.class']");
      if (classSelect?.length) {
        const shouldDisableClass = !this.formData.level0;
        if (shouldDisableClass) {
          classSelect.prop("disabled", true);
          classSelect.attr("aria-disabled", "true");
        } else if (!this._classRolled) {
          classSelect.prop("disabled", false);
          classSelect.removeAttr("aria-disabled");
        }
      }
    }

    _findDocumentByUuid(collection, uuid) {
      if (!uuid || !collection) return null;
      let entries = [];
      if (collection instanceof Set) entries = Array.from(collection);
      else if (Array.isArray(collection)) entries = collection;
      else if (typeof collection === "object") entries = Object.values(collection);
      return entries.find((entry) => {
        const entryUuid =
          entry?.uuid ?? entry?._id ?? entry?.id ?? entry?.system?.uuid;
        return entryUuid === uuid;
      }) ?? null;
    }

    _isReadyToCreate() {
      const statsReady = this._statsRolled;
      const nameReady = Boolean(this.formData.actor.name?.trim());
      const ancestryReady = Boolean(this._getAncestryName());
      const backgroundReady = this._backgroundRolled || Boolean(this._getBackgroundName());
      const classReady = this.formData.level0
        ? Boolean(this._getClassName())
        : this._classRolled && Boolean(this._getClassName());
      const alignmentReady = Boolean(this.formData.actor.system.alignment);
      const deityReady = true;
      const gearReady = this.formData.level0
        ? this._gearRolled && this._getGearItems().length > 0
        : true;
      const goldReady = this.formData.level0 ? true : this._goldRolled;
      return (
        statsReady &&
        nameReady &&
        ancestryReady &&
        backgroundReady &&
        classReady &&
        alignmentReady &&
        deityReady &&
        gearReady &&
        goldReady
      );
    }

    _updateCreateButton(html = this.element) {
      if (!html?.find) return;
      const button = html.find("[data-action='create-character']");
      if (!button?.length) return;
      const ready = this._isReadyToCreate();
      button.prop("disabled", !ready);
      if (ready) {
        button.removeAttr("aria-disabled");
      } else {
        button.attr("aria-disabled", "true");
      }
    }

    _shouldDisableStatsRandomizer() {
      if (!this._statsRolled) return false;
      return this._getAbilityValues().some((value) => value >= 14);
    }

    _getAbilityValues() {
      const abilities = this.formData?.actor?.system?.abilities ?? {};
      return Object.values(abilities).map((entry) => {
        const base = entry?.base;
        const numeric = Number(base);
        return Number.isFinite(numeric) ? numeric : 0;
      });
    }

    async _syncChatSummary(forceCreate = false) {
      try {
        if (forceCreate) this._summaryActive = true;
        if (!this._summaryActive && !this._summaryMessageId) return;

        const content = this._buildSummaryCard();
        if (!content) return;

        if (this._summaryMessageId) {
          const message = game.messages?.get(this._summaryMessageId);
          if (message) {
            await message.update({ content });
            return;
          }
        }

        if (!this._summaryActive) return;

        const speakerOptions = {};
        if (this.actorUid) {
          const actor = game.actors?.get(this.actorUid);
          if (actor) speakerOptions.actor = actor;
        }
        const speaker = ChatMessage.getSpeaker(speakerOptions);
        const msg = await ChatMessage.create({
          type: CONST.CHAT_MESSAGE_TYPES.OTHER,
          content,
          speaker,
        });
        this._summaryMessageId = msg?.id ?? this._summaryMessageId;
      } catch (error) {
        console.error(`${MODULE_ID} | Failed to sync summary`, error);
      }
    }

    async _createCharacter(event) {
      this._completed = true;
      this._aborted = false;
      return super._createCharacter(event);
    }

    async close(options) {
      if (!this._completed && this._summaryMessageId) {
        this._aborted = true;
        await this._syncChatSummary(true);
      }
      return super.close(options);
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
