import AppIcon from "@/components/common/app-icon";
import { AppIcons } from "@/components/common/app-icons";
import { useState } from "react";
import { View, type KeyboardTypeOptions } from "react-native";
import { Button, Input, Typography } from "panelui-native";
import { getErrorMessage, isApiError } from "@/api/api-error";
import { useTranslation } from "@/stores/use-locale";
import type { TranslationKey } from "@/locales";

type Field = {
  name: string;
  label: TranslationKey;
  secret?: boolean;
  keyboard?: KeyboardTypeOptions;
};
/** Credentials live only in this mounted form and are cleared on success. */
export default function AccountActionForm({
  fields,
  submitLabel,
  onSubmit,
  onSuccess,
  destructive = false,
}: {
  fields: Field[];
  submitLabel: string;
  onSubmit: (values: Record<string, string>) => Promise<unknown>;
  onSuccess: () => void;
  destructive?: boolean;
}) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState<Record<string, boolean>>({});
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (busy) return;
    setBusy(true);
    setErrors({});
    setMessage("");
    await (async () => {
      try {
        await onSubmit(values);
        setValues({});
        setVisible({});
        onSuccess();
      } catch (error) {
        const fieldErrors = isApiError(error) && error.status === 422 ? (error.errors ?? {}) : {};
        setErrors(fieldErrors);
        setMessage(
          fields.some((field) => fieldErrors[field.name]?.length) ? "" : getErrorMessage(error)
        );
      }
    })().finally(() => setBusy(false));
  };
  return (
    <View className="gap-6">
      {fields.map((field) => (
        <Input
          key={field.name}
          testID={`account-${field.name}`}
          label={t(field.label)}
          value={values[field.name] ?? ""}
          onChangeText={(value) => setValues((current) => ({ ...current, [field.name]: value }))}
          errorMessage={errors[field.name]?.[0]}
          secureTextEntry={field.secret && !visible[field.name]}
          endContent={
            field.secret ? (
              <Button
                variant="ghost"
                size="icon"
                className="min-h-12 min-w-12"
                accessibilityLabel={t(
                  visible[field.name] ? "auth.hidePassword" : "auth.showPassword"
                )}
                onPress={() =>
                  setVisible((current) => ({ ...current, [field.name]: !current[field.name] }))
                }
              >
                <AppIcon icon={visible[field.name] ? AppIcons.eyeOff : AppIcons.eye} size={20} />
              </Button>
            ) : undefined
          }
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType={field.keyboard}
          autoComplete={field.secret ? "off" : undefined}
          editable={!busy}
          isRequired
        />
      ))}
      {message ? (
        <Typography accessibilityRole="alert" type="body-sm" className="text-destructive">
          {message}
        </Typography>
      ) : null}
      <Button
        variant={destructive ? "destructive" : "primary"}
        loading={busy}
        disabled={busy}
        onPress={() => void submit()}
      >
        {submitLabel}
      </Button>
    </View>
  );
}
