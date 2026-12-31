const buttons = document.querySelectorAll("[data-tweak]");
const status = document.getElementById("status");

window.addEventListener("pywebviewready", () => {
  buttons.forEach((button) => {
    button.disabled = false;
    button.addEventListener("click", async () => {
      buttons.forEach((item) => {
        item.disabled = true;
      });
      status.textContent = "Применение настройки...";

      try {
        status.textContent = await window.pywebview.api.apply_tweak(
          button.dataset.tweak,
        );
      } catch (error) {
        status.textContent = `Ошибка: ${error.message || error}`;
      } finally {
        buttons.forEach((item) => {
          item.disabled = false;
        });
      }
    });
  });
  status.textContent = "Выберите настройку.";
});