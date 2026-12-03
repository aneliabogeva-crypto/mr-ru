// Асистентът в чата отговаря сам по правила (src/lib/assistant/engine.js).
// ai: true праща неразпознатите въпроси към функцията „assistant“ в Supabase,
// която пита Claude. Включете след като функцията е публикувана и има ANTHROPIC_API_KEY.
// photo: модулът „Снимай стаята“ (функция „photo-design“ в Supabase, също с ANTHROPIC_API_KEY).
// Докато е false, бутонът не се показва на клиентите.
export const ASSISTANT = {
  ai: false,
  photo: false,
};
