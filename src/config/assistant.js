// Асистентът в чата отговаря сам по правила (src/lib/assistant/engine.js).
// ai: true праща неразпознатите въпроси към функцията „assistant“ в Supabase,
// която пита Claude. Включете след като функцията е публикувана и има ANTHROPIC_API_KEY.
export const ASSISTANT = {
  ai: false,
};
