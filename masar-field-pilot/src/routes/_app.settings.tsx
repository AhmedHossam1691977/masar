import { createFileRoute } from "@tanstack/react-router";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useI18n, type Locale } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";

export const Route = createFileRoute("/_app/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  const { t, locale, setLocale } = useI18n();
  const { theme, setTheme } = useTheme();

  const langs: { code: Locale; label: string }[] = [
    { code: "en", label: "English" },
    { code: "ar", label: "العربية" },
  ];

  const themes: { code: "light" | "dark" | "system"; label: string }[] = [
    { code: "light", label: t("common.light") },
    { code: "dark", label: t("common.dark") },
    { code: "system", label: t("common.system") },
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">{t("nav.settings")}</h1>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("common.language")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {langs.map((l) => (
            <Button
              key={l.code}
              variant={locale === l.code ? "default" : "outline"}
              onClick={() => setLocale(l.code)}
            >
              {l.label}
            </Button>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("common.theme")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {themes.map((th) => (
            <Button
              key={th.code}
              variant={theme === th.code ? "default" : "outline"}
              onClick={() => setTheme(th.code)}
            >
              {th.label}
            </Button>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
