import { state } from "../state.js";
import { initials, renderLogo, roleLabel, setText } from "../ui.js";

function renderProfile() {
  const user = state.currentUser;
  if (!user) return;
  const institution =
    state.institution || {
      id: user.institution_id,
      name: "Établissement",
      logo_url: null,
    };

  setText("sidebarInstitutionName", institution.name);
  setText("profileInstitutionName", institution.name);
  renderLogo("sidebarInstitutionLogo", institution);
  renderLogo("profileInstitutionLogo", institution);

  setText("sidebarUserName", user.full_name);
  setText("sidebarUserRole", roleLabel(user.type));
  setText("profileUserName", user.full_name);
  setText("profileUserRole", roleLabel(user.type));
  setText("sidebarUserInitials", initials(user.full_name));
  setText("mobileUserInitials", initials(user.full_name));
}

export { renderProfile };
