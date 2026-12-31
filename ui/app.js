const status = document.getElementById("status");
const pages = [...document.querySelectorAll(".page")];
const themeInputs = [...document.querySelectorAll('input[name="theme"]')];
const settingsList = document.getElementById("settings-list");
const applyButton = document.getElementById("apply-button");
const stepIndicator = document.getElementById("step-indicator");
const progressFill = document.getElementById("progress-fill");
const stepCounter = document.getElementById("step-counter");
const wizardSteps = [
  "theme",
  "extensions",
  "hidden-files",
  "clipboard",
  "this-pc",
  "text-scale",
  "cursor-size",
  "mouse-speed",
  "taskbar-alignment",
  "taskbar-search",
  "cursor",
  "night-light",
  "auto-hdr",
  "mouse-settings",
  "start-menu",
  "brightness",
  "auto-theme",
  "rainmeter",
  "rainmeter-skin",
  "cursor-download",
  "wallpaper",
  "equalizer",
];
const stepTitles = [
  "Выбор темы",
  "Расширения файлов",
  "Скрытые файлы",
  "История буфера обмена",
  "Проводник",
  "Размер текста",
  "Размер указателя",
  "Скорость мыши",
  "Панель задач",
  "Поиск на панели задач",
  "Курсор",
  "Ночной свет",
  "Auto HDR",
  "Настройки мыши",
  "Меню «Пуск»",
  "Яркость",
  "Автотема",
  "Rainmeter",
  "Скин часов",
  "Курсоры",
  "Обои рабочего стола",
  "Эквалайзер",
];
const progressBar = stepIndicator.querySelector(".progress");
const systemSettings = [
  ["show-hidden-files", "Показывать скрытые файлы", "show_hidden_files"],
  ["clipboard-history", "История буфера обмена (Win + V)", "clipboard_history"],
  ["explorer-this-pc", "Открывать проводник в разделе «Этот компьютер»", "explorer_this_pc"],
];
const customizableSettings = [
  {
    id: "text_scale",
    label: "Размер текста Windows",
    enabledId: "text-scale-enabled",
    valueId: "text-scale",
    type: "range",
    min: 100,
    max: 225,
    step: 5,
    defaultValue: 100,
    unit: "%",
  },
  {
    id: "cursor_size",
    label: "Размер указателя мыши",
    enabledId: "cursor-size-enabled",
    valueId: "cursor-size",
    type: "range",
    min: 1,
    max: 15,
    step: 1,
    defaultValue: 1,
  },
  {
    id: "mouse_speed",
    label: "Скорость указателя мыши",
    enabledId: "mouse-speed-enabled",
    valueId: "mouse-speed",
    type: "range",
    min: 1,
    max: 20,
    step: 1,
    defaultValue: 10,
  },
  {
    id: "taskbar_alignment",
    label: "Выравнивание панели задач",
    enabledId: "taskbar-alignment-enabled",
    valueId: "taskbar-alignment",
    type: "select",
    defaultValue: "1",
    choices: [["1", "По центру"], ["0", "Слева"]],
  },
  {
    id: "taskbar_search",
    label: "Поиск на панели задач",
    enabledId: "taskbar-search-enabled",
    valueId: "taskbar-search",
    type: "select",
    defaultValue: "2",
    choices: [["2", "Строка поиска"], ["1", "Только значок"], ["0", "Скрыть"]],
  },
];
progressBar.setAttribute("aria-valuemax", wizardSteps.length);
let ready = false;
let applying = false;
let completed = false;
let selectedWallpaper = null;
let selectedCursor = null;
let restoringProgress = true;
let navigatedDuringRestore = false;
let pageSaveQueue = Promise.resolve();

function savePage(name) {
  pageSaveQueue = pageSaveQueue.then(async () => {
    try {
      await window.pywebview.api.save_last_page(name);
    } catch (error) {
      status.textContent = `Не удалось сохранить страницу: ${error.message || error}`;
    }
  });
}

function showPage(name, persist = true) {
  const targetPage = pages.find((page) => page.dataset.page === name);
  if (!targetPage) {
    status.textContent = `Неизвестный шаг настройки: ${name}`;
    return;
  }
  if (persist && restoringProgress) navigatedDuringRestore = true;

  pages.forEach((page) => {
    const active = page === targetPage;
    page.hidden = !active;
    page.classList.toggle("active", active);
  });

  const step = wizardSteps.indexOf(name);
  const isWizardStep = step !== -1;
  stepIndicator.hidden = !isWizardStep;
  if (isWizardStep) {
    stepCounter.textContent = `ШАГ ${step + 1} ИЗ ${wizardSteps.length} · ${stepTitles[step].toUpperCase()}`;
    progressFill.style.width = `${((step + 1) / wizardSteps.length) * 100}%`;
    progressBar.setAttribute("aria-valuenow", step + 1);
  }
  status.textContent = "";
  if (name === "summary") renderSummary();
  if (name === "wallpaper") updateWallpaperName();
  if (persist && ready) savePage(name);
}

function selectedSettings() {
  const theme = themeInputs.find((input) => input.checked)?.value;
  const settings = theme ? [theme] : [];
  const values = {};
  if (document.getElementById("show-extensions").checked) {
    settings.push("show_extensions");
  }
  systemSettings.forEach(([inputId, , tweakId]) => {
    if (document.getElementById(inputId).checked) settings.push(tweakId);
  });
  customizableSettings.forEach((setting) => {
    if (!document.getElementById(setting.enabledId).checked) return;
    settings.push(setting.id);
    const value = document.getElementById(setting.valueId).value;
    values[setting.id] = setting.id === "mouse_speed" ? value : Number(value);
  });
  const cursorMode = document.getElementById("cursor-mode").value;
  if (cursorMode !== "unchanged") {
    settings.push("custom_cursor");
    values.custom_cursor = cursorMode === "standard"
      ? "__windows_default__"
      : selectedCursor;
  }
  return { ids: settings, values };
}

function settingRow(label, control, description) {
  const item = document.createElement("li");
  const editor = document.createElement("div");
  editor.className = "setting-editor";
  const text = document.createElement("div");
  const title = document.createElement("strong");
  title.textContent = label;
  let detail;
  text.append(title);
  if (description) {
    detail = document.createElement("small");
    detail.className = "setting-value";
    detail.textContent = description;
    text.append(detail);
  }
  editor.append(text, control);
  item.append(editor);
  settingsList.append(item);
  return detail;
}

function renderSummary() {
  settingsList.replaceChildren();

  const theme = themeInputs.find((input) => input.checked)?.value;
  const themeSelect = document.createElement("select");
  themeSelect.setAttribute("aria-label", "Тема Windows");
  [
    ["unchanged", "Не менять"],
    ["dark_theme", "Тёмная"],
    ["light_theme", "Светлая"],
  ].forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    option.selected = theme ? value === theme : value === "unchanged";
    themeSelect.append(option);
  });
  themeSelect.disabled = applying;
  themeSelect.addEventListener("change", () => {
    themeInputs.forEach((input) => {
      input.checked =
        themeSelect.value !== "unchanged" && input.value === themeSelect.value;
    });
    markSettingsChanged();
    renderSummary();
  });
  settingRow("Тема Windows", themeSelect);

  const extensionsToggle = document.createElement("input");
  extensionsToggle.type = "checkbox";
  extensionsToggle.checked = document.getElementById("show-extensions").checked;
  extensionsToggle.disabled = applying;
  extensionsToggle.setAttribute("aria-label", "Показывать расширения файлов");
  extensionsToggle.addEventListener("change", () => {
    document.getElementById("show-extensions").checked = extensionsToggle.checked;
    markSettingsChanged();
    renderSummary();
  });
  settingRow(
    "Расширения файлов",
    extensionsToggle,
    extensionsToggle.checked ? "Показывать" : "Оставить без изменений",
  );

  systemSettings.forEach(([inputId, label]) => {
    const source = document.getElementById(inputId);
    const toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.checked = source.checked;
    toggle.disabled = applying;
    toggle.setAttribute("aria-label", label);
    toggle.addEventListener("change", () => {
      source.checked = toggle.checked;
      markSettingsChanged();
      renderSummary();
    });
    settingRow(label, toggle, toggle.checked ? "Включить" : "Не менять");
  });

  customizableSettings.forEach((setting) => {
    const sourceToggle = document.getElementById(setting.enabledId);
    const sourceValue = document.getElementById(setting.valueId);
    const control = document.createElement("div");
    control.className = "editor-actions";
    const toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.checked = sourceToggle.checked;
    toggle.disabled = applying;
    toggle.setAttribute("aria-label", `Применить: ${setting.label}`);
    const valueControl = document.createElement(setting.type === "range" ? "input" : "select");
    valueControl.disabled = applying || !toggle.checked;
    valueControl.setAttribute("aria-label", setting.label);
    if (setting.type === "range") {
      valueControl.type = "range";
      valueControl.min = setting.min;
      valueControl.max = setting.max;
      valueControl.step = setting.step;
      valueControl.value = sourceValue.value;
      const output = document.createElement("span");
      output.className = "setting-value";
      output.textContent = `${sourceValue.value}${setting.unit || ""}`;
      control.append(toggle, valueControl, output);
      valueControl.addEventListener("input", () => {
        sourceValue.value = valueControl.value;
        output.textContent = `${valueControl.value}${setting.unit || ""}`;
        detail.textContent = `Установить: ${output.textContent}`;
        markSettingsChanged();
      });
    } else {
      setting.choices.forEach(([value, label]) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = label;
        option.selected = value === sourceValue.value;
        valueControl.append(option);
      });
      control.append(toggle, valueControl);
      valueControl.addEventListener("change", () => {
        sourceValue.value = valueControl.value;
        detail.textContent = `Установить: ${valueControl.selectedOptions[0].textContent}`;
        markSettingsChanged();
      });
    }
    const currentDescription = () => {
      if (!toggle.checked) return "Не менять";
      if (setting.type === "range") {
        return `Установить: ${valueControl.value}${setting.unit || ""}`;
      }
      return `Установить: ${valueControl.selectedOptions[0].textContent}`;
    };
    const detail = settingRow(setting.label, control, currentDescription());
    toggle.addEventListener("change", () => {
      sourceToggle.checked = toggle.checked;
      valueControl.disabled = applying || !toggle.checked;
      detail.textContent = currentDescription();
      markSettingsChanged();
    });
  });

  const cursorActions = document.createElement("div");
  cursorActions.className = "editor-actions";
  const cursorMode = document.createElement("select");
  cursorMode.setAttribute("aria-label", "Выбор курсора");
  [
    ["unchanged", "Не менять"],
    ["standard", "Стандартный Windows"],
    ["custom", "Пользовательский файл"],
  ].forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    option.selected = value === document.getElementById("cursor-mode").value;
    cursorMode.append(option);
  });
  cursorMode.disabled = applying;
  cursorMode.addEventListener("change", () => {
    document.getElementById("cursor-mode").value = cursorMode.value;
    updateCursorName();
    markSettingsChanged();
    renderSummary();
  });
  cursorActions.append(cursorMode);
  if (cursorMode.value === "custom") {
    const chooseCursorButton = document.createElement("button");
    chooseCursorButton.className = "secondary";
    chooseCursorButton.type = "button";
    chooseCursorButton.textContent = selectedCursor ? "Изменить файл" : "Выбрать файл";
    chooseCursorButton.disabled = applying || !ready;
    chooseCursorButton.addEventListener("click", chooseCursor);
    cursorActions.append(chooseCursorButton);
  }
  settingRow(
    "Курсор мыши",
    cursorActions,
    cursorMode.value === "custom"
      ? (selectedCursor ? fileName(selectedCursor) : "Выберите файл .cur или .ani")
      : cursorMode.value === "standard" ? "Стандартный курсор Windows" : "Не менять",
  );

  const wallpaperActions = document.createElement("div");
  wallpaperActions.className = "editor-actions";
  const chooseButton = document.createElement("button");
  chooseButton.className = "secondary";
  chooseButton.type = "button";
  chooseButton.textContent = selectedWallpaper ? "Изменить" : "Выбрать файл";
  chooseButton.disabled = applying || !ready;
  chooseButton.addEventListener("click", chooseWallpaper);
  wallpaperActions.append(chooseButton);
  if (selectedWallpaper) {
    const clearButton = document.createElement("button");
    clearButton.className = "secondary";
    clearButton.type = "button";
    clearButton.textContent = "Убрать";
    clearButton.disabled = applying;
    clearButton.addEventListener("click", () => {
      selectedWallpaper = null;
      markSettingsChanged();
      renderSummary();
    });
    wallpaperActions.append(clearButton);
  }
  settingRow(
    "Обои рабочего стола",
    wallpaperActions,
    selectedWallpaper ? fileName(selectedWallpaper) : "Оставить без изменений",
  );

  applyButton.disabled = !ready || applying;
}

function markSettingsChanged() {
  if (!completed) return;
  completed = false;
  document.getElementById("summary-title").textContent = "Проверьте настройки";
  document.getElementById("summary-description").textContent =
    "Настройки изменены. Примените их или вернитесь к предыдущим шагам.";
  applyButton.hidden = false;
  applyButton.textContent = "Применить изменения";
  status.textContent = "";
}

function startOver() {
  if (applying) return;
  themeInputs.forEach((input) => {
    input.checked = false;
  });
  document.getElementById("show-extensions").checked = true;
  systemSettings.forEach(([inputId]) => {
    document.getElementById(inputId).checked = false;
  });
  customizableSettings.forEach((setting) => {
    document.getElementById(setting.enabledId).checked = false;
    document.getElementById(setting.valueId).value = setting.defaultValue;
    document.getElementById(setting.valueId).disabled = true;
  });
  document.getElementById("cursor-mode").value = "unchanged";
  selectedWallpaper = null;
  selectedCursor = null;
  completed = false;
  document.getElementById("summary-title").textContent = "Проверьте настройки";
  document.getElementById("summary-description").textContent =
    "Настройки можно изменить здесь или вернуться к предыдущим шагам.";
  applyButton.hidden = false;
  applyButton.textContent = "Применить настройки";
  updateWallpaperName();
  updateCursorName();
  updateRangeLabels();
  showPage("welcome");
}

function fileName(path) {
  return path.split(/[\\/]/).pop();
}

function updateWallpaperName() {
  document.getElementById("wallpaper-name").textContent = selectedWallpaper
    ? `Выбран файл: ${fileName(selectedWallpaper)}`
    : "Файл не выбран";
}

function updateCursorName() {
  document.getElementById("cursor-name").textContent = selectedCursor
    ? `Выбран файл: ${fileName(selectedCursor)}`
    : "Файл не выбран";
  document.getElementById("cursor-button").disabled =
    applying || document.getElementById("cursor-mode").value !== "custom";
}

function updateRangeLabels() {
  customizableSettings.forEach((setting) => {
    if (setting.type !== "range") return;
    const value = document.getElementById(setting.valueId).value;
    document.getElementById(`${setting.valueId}-value`).textContent =
      `${value}${setting.unit || ""}`;
  });
}

async function chooseWallpaper() {
  if (!ready || applying) return;
  try {
    const path = await window.pywebview.api.choose_wallpaper();
    if (path) {
      selectedWallpaper = path;
      markSettingsChanged();
      status.textContent = `Выбраны обои: ${fileName(path)}`;
      updateWallpaperName();
      renderSummary();
    }
  } catch (error) {
    status.textContent = `Не удалось выбрать изображение: ${error.message || error}`;
  }
}

async function chooseCursor() {
  if (!ready || applying) return;
  try {
    const path = await window.pywebview.api.choose_cursor();
    if (path) {
      selectedCursor = path;
      markSettingsChanged();
      updateCursorName();
      renderSummary();
      status.textContent = `Выбран курсор: ${fileName(path)}`;
    }
  } catch (error) {
    status.textContent = `Не удалось выбрать курсор: ${error.message || error}`;
  }
}

document.querySelectorAll("[data-next]").forEach((button) => {
  button.addEventListener("click", () => {
    if (button.dataset.next === "extensions" && !themeInputs.some((input) => input.checked)) {
      status.textContent = "Сначала выберите тему.";
      return;
    }
    showPage(button.dataset.next);
  });
});

document.querySelectorAll("[data-back]").forEach((button) => {
  button.addEventListener("click", () => showPage(button.dataset.back));
});

document.querySelectorAll("[data-skip]").forEach((button) => {
  button.addEventListener("click", () => {
    const currentPage = button.closest(".page").dataset.page;
    const tweakIdByPage = {
      "text-scale": "text_scale",
      "cursor-size": "cursor_size",
      "mouse-speed": "mouse_speed",
      "taskbar-alignment": "taskbar_alignment",
      "taskbar-search": "taskbar_search",
    };
    const tweakId = tweakIdByPage[currentPage];
    if (tweakId) {
      const setting = customizableSettings.find((item) => item.id === tweakId);
      document.getElementById(setting.enabledId).checked = false;
      document.getElementById(setting.valueId).value = setting.defaultValue;
      document.getElementById(setting.valueId).disabled = true;
    }

    switch (currentPage) {
      case "theme":
        themeInputs.forEach((input) => {
          input.checked = false;
        });
        break;
      case "extensions":
        document.getElementById("show-extensions").checked = false;
        break;
      case "hidden-files":
        document.getElementById("show-hidden-files").checked = false;
        break;
      case "clipboard":
        document.getElementById("clipboard-history").checked = false;
        break;
      case "this-pc":
        document.getElementById("explorer-this-pc").checked = false;
        break;
      case "cursor":
        document.getElementById("cursor-mode").value = "unchanged";
        selectedCursor = null;
        updateCursorName();
        break;
      case "wallpaper":
        selectedWallpaper = null;
        updateWallpaperName();
        break;
    }

    markSettingsChanged();
    updateRangeLabels();
    const currentStep = wizardSteps.indexOf(currentPage);
    showPage(wizardSteps[currentStep + 1] || "summary");
  });
});

document.querySelectorAll("[data-external]").forEach((button) => {
  button.addEventListener("click", async () => {
    if (!ready) return;
    try {
      status.textContent = await window.pywebview.api.open_external_page(
        button.dataset.external,
      );
    } catch (error) {
      status.textContent = `Не удалось открыть страницу: ${error.message || error}`;
    }
  });
});

document.getElementById("wallpaper-button").addEventListener("click", chooseWallpaper);
document.getElementById("cursor-button").addEventListener("click", chooseCursor);
document.getElementById("cursor-mode").addEventListener("change", () => {
  updateCursorName();
  markSettingsChanged();
  renderSummary();
});
document.getElementById("start-over-button").addEventListener("click", startOver);

applyButton.addEventListener("click", async () => {
  if (!ready || applying) return;
  const selection = selectedSettings();
  if (
    document.getElementById("cursor-mode").value === "custom"
    && !selectedCursor
  ) {
    status.textContent = "Выберите файл курсора .cur или .ani.";
    return;
  }
  if (!selection.ids.length && !selectedWallpaper) {
    completed = true;
    document.getElementById("summary-title").textContent = "Настройки не менялись";
    document.getElementById("summary-description").textContent =
      "Все параметры оставлены по умолчанию.";
    applyButton.hidden = true;
    status.textContent = "Пропуск завершён; настройки Windows не изменялись.";
    return;
  }
  applying = true;
  document.querySelectorAll("button, input, select").forEach((control) => {
    control.disabled = true;
  });
  status.textContent = "Применение настроек...";
  try {
    const result = await window.pywebview.api.apply_settings(
      selection.ids,
      selectedWallpaper,
      Object.keys(selection.values).length ? selection.values : null,
    );
    completed = true;
    document.getElementById("summary-title").textContent = "Настройка завершена!";
    document.getElementById("summary-description").textContent = result;
    applyButton.hidden = true;
    status.textContent = "Все выбранные настройки успешно применены.";
  } catch (error) {
    status.textContent = `Не удалось применить настройки: ${error.message || error}`;
  } finally {
    applying = false;
    document.querySelectorAll("button, input, select").forEach((control) => {
      control.disabled = false;
    });
    customizableSettings.forEach((setting) => {
      document.getElementById(setting.valueId).disabled =
        !document.getElementById(setting.enabledId).checked;
    });
    updateCursorName();
    renderSummary();
    if (completed) applyButton.hidden = true;
  }
});

document.getElementById("appearance-toggle").addEventListener("click", () => {
  const windowElement = document.querySelector(".window");
  windowElement.dataset.theme = windowElement.dataset.theme === "light" ? "dark" : "light";
});

themeInputs.forEach((input) => input.addEventListener("change", () => {
  markSettingsChanged();
  renderSummary();
}));
document.getElementById("show-extensions").addEventListener("change", () => {
  markSettingsChanged();
  renderSummary();
});
systemSettings.forEach(([inputId]) => {
  document.getElementById(inputId).addEventListener("change", () => {
    markSettingsChanged();
    renderSummary();
  });
});
customizableSettings.forEach((setting) => {
  const enabled = document.getElementById(setting.enabledId);
  const value = document.getElementById(setting.valueId);
  enabled.addEventListener("change", () => {
    value.disabled = !enabled.checked;
    markSettingsChanged();
  });
  value.addEventListener("input", () => {
    updateRangeLabels();
    markSettingsChanged();
  });
  value.addEventListener("change", () => {
    markSettingsChanged();
  });
});

window.addEventListener("pywebviewready", async () => {
  ready = true;
  renderSummary();
  let restoreError = false;
  try {
    const savedPage = await window.pywebview.api.get_last_page();
    if (!pages.some((page) => page.dataset.page === savedPage)) {
      throw new Error(`Неизвестная сохранённая страница: ${savedPage}`);
    }
    if (!navigatedDuringRestore) showPage(savedPage, false);
  } catch (error) {
    restoreError = true;
    status.textContent = `Не удалось восстановить страницу: ${error.message || error}`;
  } finally {
    restoringProgress = false;
    if (navigatedDuringRestore) {
      const activePage = pages.find((page) => page.classList.contains("active"));
      if (activePage) savePage(activePage.dataset.page);
    }
  }
  if (!restoreError) status.textContent = "Готовы к настройке.";
});

window.addEventListener("error", (event) => {
  status.textContent = `Ошибка интерфейса: ${event.message}`;
});

window.addEventListener("unhandledrejection", (event) => {
  status.textContent = `Ошибка интерфейса: ${event.reason?.message || event.reason}`;
});
