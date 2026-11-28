import { View } from "react-native";
import { useState } from "react";
import { Button, Card, Typography } from "panelui-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { router } from "expo-router";
import { forgotPassword } from "@/api/endpoints/auth";
import AccountActionForm from "@/components/common/account-action-form";
import { useTranslation } from "@/stores/use-locale";

export default function ForgotPasswordScreen() {
  const { t } = useTranslation();
  const [sent, setSent] = useState(false);
  return (
    <KeyboardAwareScrollView
      className="flex-1 bg-background"
      contentContainerClassName="flex-grow justify-center px-4 py-safe"
      keyboardShouldPersistTaps="handled"
    >
      <Card className="w-full max-w-md self-center">
        <Card.Header>
          <Card.Title>{t("accountAuth.forgotPassword")}</Card.Title>
          <Card.Description>{t("accountAuth.resetInBrowser")}</Card.Description>
        </Card.Header>
        <Card.Content className="gap-4">
          {sent ? (
            <Typography accessibilityRole="alert">{t("accountAuth.forgotConfirmation")}</Typography>
          ) : (
            <AccountActionForm
              fields={[{ name: "email", label: "auth.email", keyboard: "email-address" }]}
              submitLabel={t("accountAuth.sendReset")}
              onSubmit={(values) => forgotPassword({ email: values.email?.trim() ?? "" })}
              onSuccess={() => setSent(true)}
            />
          )}
          <View>
            <Button variant="ghost" onPress={() => router.replace("/sign-in")}>
              {t("accountAuth.backToSignIn")}
            </Button>
          </View>
        </Card.Content>
      </Card>
    </KeyboardAwareScrollView>
  );
}
