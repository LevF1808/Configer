import re
import unittest
from html.parser import HTMLParser
from pathlib import Path


UI_DIR = Path(__file__).parents[1] / "ui"


class WizardNavigationParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.page_ids = set()
        self.current_page = None
        self.next_pages = {}
        self.back_pages = {}

    def handle_starttag(self, tag, attributes):
        attributes = dict(attributes)
        if tag == "section" and "data-page" in attributes:
            self.current_page = attributes["data-page"]
            self.page_ids.add(self.current_page)
        if self.current_page and "data-next" in attributes:
            self.next_pages.setdefault(self.current_page, []).append(
                attributes["data-next"]
            )
        if self.current_page and "data-back" in attributes:
            self.back_pages[self.current_page] = attributes["data-back"]

    def handle_endtag(self, tag):
        if tag == "section":
            self.current_page = None


class WizardFlowTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.parser = WizardNavigationParser()
        cls.parser.feed((UI_DIR / "index.html").read_text(encoding="utf-8"))
        app_js = (UI_DIR / "app.js").read_text(encoding="utf-8")
        match = re.search(
            r"const allWizardSteps = \[(.*?)\];",
            app_js,
            flags=re.DOTALL,
        )
        if not match:
            raise AssertionError("Wizard step list was not found")
        cls.steps = re.findall(r'"([^"]+)"', match.group(1))

    def test_wizard_step_order_keeps_related_settings_together(self):
        page_ids = self.parser.page_ids - {"welcome", "summary", "chat"}
        self.assertEqual(set(self.steps), page_ids)

        for related_steps in (
            [
                "theme",
                "accent-color",
                "brightness",
                "night-light",
                "auto-hdr",
                "text-scale",
                "wallpaper",
                "auto-theme",
                "rainmeter",
                "rainmeter-skin",
            ],
            ["extensions", "hidden-files", "this-pc", "explorer-quick-access"],
            ["cursor-size", "cursor"],
            ["mouse-speed", "mouse-settings"],
            ["taskbar-alignment", "taskbar-search"],
            ["sound-settings", "equalizer"],
        ):
            start = self.steps.index(related_steps[0])
            self.assertEqual(
                self.steps[start : start + len(related_steps)],
                related_steps,
            )

    def test_first_manual_setup_page_theme_description_has_english_translation(self):
        html = (UI_DIR / "index.html").read_text(encoding="utf-8")
        app_js = (UI_DIR / "app.js").read_text(encoding="utf-8")
        description = (
            "Выберите светлую или тёмную тему. Если оставить без выбора, "
            "сохранится тема Windows по умолчанию."
        )

        self.assertIn(description, html)
        self.assertIn(
            f'"{description}": "Choose a light or dark theme. If you leave it '
            "unselected, the default Windows theme will be kept.",
            app_js,
        )

    def test_section_intro_is_an_overlay_not_a_wizard_step(self):
        html = (UI_DIR / "index.html").read_text(encoding="utf-8")
        app_js = (UI_DIR / "app.js").read_text(encoding="utf-8")
        styles = (UI_DIR / "styles.css").read_text(encoding="utf-8")

        self.assertIn('<dialog class="section-intro" id="section-intro"', html)
        self.assertNotIn("section-intro", self.steps)
        self.assertIn("showSectionIntro(nextSection)", app_js)
        self.assertIn("sectionIntro.showModal()", app_js)
        self.assertIn("setTimeout(hideSectionIntro, 1500)", app_js)
        self.assertIn("section-intro-overlay 1500ms", styles)
        self.assertIn(".section-intro:not([open])", styles)
        self.assertIn('.page[data-page="summary"]', styles)

    def test_live_previews_and_user_images_are_included(self):
        html = (UI_DIR / "index.html").read_text(encoding="utf-8")
        app_js = (UI_DIR / "app.js").read_text(encoding="utf-8")

        for asset in (
            "mond-preview.jpg",
            "rainmeter-preview.png",
            "hdr-on.png",
            "hdr-off.png",
        ):
            self.assertTrue((UI_DIR / "assets" / asset).is_file(), asset)
            self.assertIn(asset, html)

        self.assertIn("apply_live_settings", app_js)
        self.assertIn("await flushLiveSettingsApply()", app_js)
        self.assertNotIn('id="apply-button"', html)
        self.assertIn('id="theme-preview"', html)
        self.assertIn('id="text-scale-preview-text"', html)
        self.assertIn('id="cursor-preview"', html)
        self.assertIn('id="mouse-speed-preview"', html)
        self.assertIn('id="taskbar-preview-icons"', html)
        self.assertIn('id="night-light-preview"', html)
        self.assertIn('id="hdr-comparison"', html)
        self.assertIn('id="brightness-preview"', html)

    def test_summary_has_ai_and_section_navigation_without_back_button(self):
        html = (UI_DIR / "index.html").read_text(encoding="utf-8")
        app_js = (UI_DIR / "app.js").read_text(encoding="utf-8")
        summary_start = html.index('data-page="summary"')
        summary_end = html.index("</section>", summary_start)
        summary = html[summary_start:summary_end]

        self.assertIn('id="section-navigation"', summary)
        self.assertIn('data-next="chat"', summary)
        self.assertIn("Донастроить с ИИ", summary)
        self.assertNotIn("data-back=", summary)
        self.assertIn('id="wizard-utility-actions"', html)
        self.assertIn('id="finish-wizard-button"', html)
        self.assertIn('id="wizard-start-over-button"', html)
        self.assertIn("populateSectionNavigation", app_js)
        self.assertIn("reset_live_settings", app_js)

    def test_ai_page_supports_local_models_review_apply_and_progress_animation(self):
        html = (UI_DIR / "index.html").read_text(encoding="utf-8")
        app_js = (UI_DIR / "app.js").read_text(encoding="utf-8")
        styles = (UI_DIR / "styles.css").read_text(encoding="utf-8")

        for element_id in (
            "ai-summary-result",
            "ai-model",
            "ai-refresh-models",
            "ai-install-ollama",
            "ai-download-model",
            "ai-model-download-progress",
            "chat-message",
            "ai-generate",
            "ai-progress",
            "ai-recommendation",
            "ai-apply",
            "ai-result",
        ):
            self.assertIn(f'id="{element_id}"', html)
        self.assertIn("get_ai_options", app_js)
        self.assertIn("install_ollama", app_js)
        self.assertIn("download_ai_model", app_js)
        self.assertIn("get_ai_model_download_status", app_js)
        self.assertIn("resizeAIMessageInput", app_js)
        self.assertIn('class="ai-composer"', html)
        self.assertIn('class="ai-model-picker"', html)
        self.assertIn("ai-model-refresh", html)
        self.assertIn("ai-send-button", html)
        self.assertIn("recommend_ai_settings", app_js)
        self.assertIn("apply_ai_recommendation", app_js)
        generate_start = app_js.index("async function generateAIRecommendation()")
        generate_end = app_js.index("\nasync function applyAIRecommendation()", generate_start)
        generate = app_js[generate_start:generate_end]
        self.assertIn("await downloadAIModel(profile)", generate)
        self.assertLess(
            generate.index("await downloadAIModel(profile)"),
            generate.index("recommend_ai_settings"),
        )
        self.assertIn("profile.id,\n      interfaceLanguage", generate)
        self.assertIn("}, interfaceLanguage)", app_js)
        self.assertIn("Модель скачается автоматически при отправке запроса.", app_js)
        apply_start = app_js.index("async function applyAIRecommendation()")
        apply_end = app_js.index("\nasync function updateRollbackButton()", apply_start)
        self.assertIn('showPage("summary")', app_js[apply_start:apply_end])
        self.assertIn("ai-spin", styles)
        self.assertIn(".ai-composer", styles)
        self.assertIn("prefers-reduced-motion: reduce", styles)

    def test_language_toggle_refreshes_dynamic_labels_and_file_dialogs(self):
        app_js = (UI_DIR / "app.js").read_text(encoding="utf-8")
        main_py = (UI_DIR.parent / "main.py").read_text(encoding="utf-8")

        self.assertIn("updateAIProfileOptions();\n  updateAIControls();", app_js)
        self.assertIn("choose_wallpaper(interfaceLanguage)", app_js)
        self.assertIn("choose_cursor(interfaceLanguage)", app_js)
        self.assertIn('"Images (*.bmp;*.jpg;*.jpeg;*.png)"', main_py)
        self.assertIn('"Cursor files (*.cur;*.ani)"', main_py)
        for untranslated_phrase in (
            "Подготавливаем скачивание модели...",
            "Изображение без HDR",
            "Пример рабочего стола с Rainmeter и виджетом часов",
            "В одной теме можно выбрать только один вариант",
        ):
            self.assertIn(f'"{untranslated_phrase}":', app_js)

    def test_page_navigation_targets_existing_adjacent_steps(self):
        parser = self.parser
        for page_id in parser.page_ids:
            if page_id in self.steps:
                index = self.steps.index(page_id)
                expected_next = (
                    self.steps[index + 1]
                    if index + 1 < len(self.steps)
                    else "summary"
                )
                expected_back = (
                    self.steps[index - 1] if index else "welcome"
                )
            elif page_id == "welcome":
                expected_next = "theme"
                expected_back = None
            elif page_id == "summary":
                expected_next = None
                expected_back = self.steps[-1]
            else:
                expected_next = None
                expected_back = "welcome"

            for target in parser.next_pages.get(page_id, []):
                self.assertIn(target, parser.page_ids)
                if page_id not in {"welcome", "summary"} or target != "chat":
                    self.assertEqual(target, expected_next)
            if page_id in parser.back_pages:
                target = parser.back_pages[page_id]
                self.assertIn(target, parser.page_ids)
                self.assertEqual(target, expected_back)


if __name__ == "__main__":
    unittest.main()
