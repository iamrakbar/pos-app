import { useAuth } from "@/stores/use-auth";
import { router } from "expo-router";
import { Alert, Button, Card, Field, InputGroup, cn } from "panelui-native";
import { useCSSVariable } from "uniwind";
import Logo from "@/components/common/logo";
import AppIcon from "@/components/common/app-icon";
import { AppIcons } from "@/components/common/app-icons";
import { useEffect, useState, type JSX } from "react";
import { View } from "react-native";
import { KeyboardAwareScrollView, KeyboardToolbar } from "react-native-keyboard-controller";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createLoginSchema, type LoginFormValues } from "@/schemas/auth";
import { useLogin } from "@/hooks/use-login";
import { getErrorMessage, isApiError } from "@/api/api-error";
import { useResponsiveLayout } from "@/hooks/use-responsive-layout";
import { useTranslation } from "@/stores/use-locale";

export default function SignInScreen(): JSX.Element {
  const { locale, t } = useTranslation();
  const { isCompact } = useResponsiveLayout();
  const themeColorAccent = useCSSVariable("--color-primary") as string;
  const themeColorMuted = useCSSVariable("--color-muted-foreground") as string;
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const login = useLogin();
  const logoutUnconfirmed = useAuth((s) => s.logoutUnconfirmed);
  const loginSchema = createLoginSchema(t);

  const {
    control,
    clearErrors,
    setError,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    clearErrors();
  }, [clearErrors, locale]);

  const onSubmit = (values: LoginFormValues) => {
    login.mutate(values, {
      onError: (error) => {
        if (isApiError(error) && error.status === 422) {
          for (const field of ["email", "password"] as const) {
            const message = error.errors?.[field]?.[0];
            if (message) setError(field, { type: "server", message });
          }
        }
      },
    });
  };

  return (
    <>
      <KeyboardAwareScrollView
        bottomOffset={62}
        contentContainerClassName="flex-grow bg-background justify-center px-4 py-safe"
      >
        <View className="w-full">
          <Card
            className={cn(
              "items-center gap-4 w-full max-w-md self-center p-4",
              isCompact ? "py-6" : "py-10 md:gap-6"
            )}
          >
            <Logo tintColor={themeColorAccent} />

            <Field className="w-full gap-1 mt-5" invalid={!!errors.email} required>
              <Field.Label>{t("auth.email")}</Field.Label>
              <Controller
                control={control}
                name="email"
                render={({ field }) => (
                  <InputGroup className="w-full">
                    <InputGroup.Prefix isDecorative>
                      <AppIcon icon={AppIcons.person} size={16} color={themeColorMuted} />
                    </InputGroup.Prefix>
                    <InputGroup.Input
                      size="sm"
                      value={field.value}
                      onChangeText={field.onChange}
                      placeholder={t("auth.emailPlaceholder")}
                      autoCapitalize="none"
                      keyboardType="email-address"
                    />
                  </InputGroup>
                )}
              />
              {errors.email && <Field.Error>{errors.email.message}</Field.Error>}
            </Field>

            <Field className="w-full gap-1" invalid={!!errors.password} required>
              <Field.Label>{t("auth.password")}</Field.Label>
              <Controller
                control={control}
                name="password"
                render={({ field }) => (
                  <InputGroup className="w-full">
                    <InputGroup.Prefix isDecorative>
                      <AppIcon icon={AppIcons.lockClosed} size={16} color={themeColorMuted} />
                    </InputGroup.Prefix>
                    <InputGroup.Input
                      size="sm"
                      value={field.value}
                      onChangeText={field.onChange}
                      placeholder={t("auth.passwordPlaceholder")}
                      secureTextEntry={!isPasswordVisible}
                    />
                    <InputGroup.Suffix>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-11 w-11"
                        onPress={() => setIsPasswordVisible(!isPasswordVisible)}
                        accessibilityLabel={
                          isPasswordVisible ? t("auth.hidePassword") : t("auth.showPassword")
                        }
                      >
                        <AppIcon
                          icon={isPasswordVisible ? AppIcons.eyeOff : AppIcons.eye}
                          size={16}
                          color={themeColorMuted}
                        />
                      </Button>
                    </InputGroup.Suffix>
                  </InputGroup>
                )}
              />
              {errors.password && <Field.Error>{errors.password.message}</Field.Error>}
            </Field>

            {logoutUnconfirmed ? (
              <Alert>
                <Alert.Content>
                  <Alert.Title>{t("accountAuth.logoutUnconfirmed")}</Alert.Title>
                </Alert.Content>
              </Alert>
            ) : null}
            {login.isError && (
              <Alert variant="destructive">
                <Alert.Indicator />
                <Alert.Content>
                  <Alert.Title>{getErrorMessage(login.error)}</Alert.Title>
                </Alert.Content>
              </Alert>
            )}

            <Button
              className="w-full"
              onPress={() => void handleSubmit(onSubmit)()}
              loading={login.isPending}
              disabled={login.isPending}
            >
              {t("auth.login")}
            </Button>
            <Button variant="ghost" onPress={() => router.push("/forgot-password")}>
              {t("accountAuth.forgotPassword")}
            </Button>
          </Card>
        </View>
      </KeyboardAwareScrollView>
      <KeyboardToolbar />
    </>
  );
}
