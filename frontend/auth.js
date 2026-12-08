import { initPasswordToggles } from "./js/auth/shared.js";
import { initLoginPage } from "./js/auth/login.js";
import { initRegisterPage } from "./js/auth/register.js";

document.addEventListener("DOMContentLoaded", () => {
  initPasswordToggles();
  initLoginPage();
  initRegisterPage();
});
