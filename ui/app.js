const status = document.getElementById("status");
const pages = [...document.querySelectorAll(".page")];
const themeInputs = [...document.querySelectorAll('input[name="theme"]')];
const settingsList = document.getElementById("settings-list");
const applyButton = document.getElementById("apply-button");
const progressFill = document.getElementById("progress-fill");
const themeTitles = {
  dark_theme: "Тёмная тема Windows и приложений",
  light_theme: "Светлая тема Windows и приложений",
};
let ready = false;
let applying = false;
let completed = false;

function showPage(name) {
  pages.forEach((page) => {
    const active = page.dataset.page === name;
    page.hidden = !active;
    page.classList.toggle("active", active);
  });
  const steps = ["welcome", "theme", "explorer", "summary"];
  progressFill.style.width = `${(steps.indexOf(name) / (steps.length - 1)) * 100}%`;
  status.textContent = "";
  if (name === "summary") renderSummary();
}

function selectedSettings() {
  const theme = themeInputs.find((input) => input.checked)?.value;
  const settings = theme ? [theme] : [];
  if (document.getElementById("show-extensions").checked) {
    settings.push("show_extensions");
  }
  return settings;
}

function renderSummary() {
  settingsList.replaceChildren();
  const theme = themeInputs.find((input) => input.checked)?.value;
  const themeItem = document.createElement("li");
  const themeLabel = document.createElement("label");
  themeLabel.className = "setting-editor";
  themeLabel.append(document.createTextNode("Тема Windows"));
  const themeSelect = document.createElement("select");
  themeSelect.setAttribute("aria-label", "Тема Windows");
  [
    ["dark_theme", "Тёмная"],
    ["light_theme", "Светлая"],
  ].forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    option.selected = value === theme;
    themeSelect.append(option);
  });
  themeSelect.disabled = applying;
  themeSelect.addEventListener("change", () => {
    themeInputs.forEach((input) => {
      input.checked = input.value === themeSelect.value;
    });
    markSettingsChanged();
    renderSummary();
  });
  themeLabel.append(themeSelect);
  themeItem.append(themeLabel);
  settingsList.append(themeItem);

  const extensionsItem = document.createElement("li");
  const extensionsLabel = document.createElement("label");
  extensionsLabel.className = "setting-editor";
  extensionsLabel.append(document.createTextNode("Расширения файлов"));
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
  const extensionsDescription = document.createElement("span");
  extensionsDescription.className = "setting-value";
  extensionsDescription.textContent = extensionsToggle.checked
    ? "Показывать"
    : "Оставить без изменений";
  extensionsLabel.append(extensionsDescription, extensionsToggle);
  extensionsItem.append(extensionsLabel);
  settingsList.append(extensionsItem);

  applyButton.disabled = !ready || !theme || applying;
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

document.querySelectorAll("[data-next]").forEach((button) => {
  button.addEventListener("click", () => {
    if (button.dataset.next === "explorer" && !themeInputs.some((input) => input.checked)) {
      status.textContent = "Сначала выберите тему.";
      return;
    }
    showPage(button.dataset.next);
  });
});

document.querySelectorAll("[data-back]").forEach((button) => {
  button.addEventListener("click", () => showPage(button.dataset.back));
});

applyButton.addEventListener("click", async () => {
  if (!ready || applying) return;
  applying = true;
  document.querySelectorAll("button, input, select").forEach((control) => {
    control.disabled = true;
  });
  status.textContent = "Применение настроек...";
  try {
    const result = await window.pywebview.api.apply_settings(selectedSettings());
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

window.addEventListener("pywebviewready", () => {
  ready = true;
  renderSummary();
  status.textContent = "Готовы к настройке.";
});