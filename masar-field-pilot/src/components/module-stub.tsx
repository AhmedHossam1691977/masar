import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/lib/i18n";

interface Props {
  title: string;
  description?: string;
  permission?: string;
}

export function ModuleStub({ title, description, permission }: Props) {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {description && (
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          )}
        </div>
        <Badge variant="outline" className="h-6">
          {t("common.comingSoon")}
        </Badge>
      </header>

      <Card className="border-dashed">
        <CardHeader>
          <CardTitle className="text-base">{title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 py-8 text-center text-sm text-muted-foreground">
          <p>{t("common.moduleStub")}</p>
          {permission && (
            <p className="text-xs">
              Required permission:{" "}
              <span className="rounded bg-muted px-1.5 py-0.5 font-mono">
                {permission}
              </span>
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
