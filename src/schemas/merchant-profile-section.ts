import type { Translate } from "@/locales";
import { merchantProfileFields, type MerchantProfileSection } from "@/utils/merchant-profile";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Resolver } from "react-hook-form";
import { createMerchantProfileSchema, type MerchantProfileFormValues } from "./merchant-profile";

export function merchantProfileSectionResolver(
  t: Translate,
  section: MerchantProfileSection
): Resolver<MerchantProfileFormValues> {
  const validate = zodResolver(createMerchantProfileSchema(t));
  return async (values, context, options) => {
    const result = await validate(values, context, options);
    const errors = Object.fromEntries(
      Object.entries(result.errors).filter(([field]) =>
        (merchantProfileFields[section] as readonly string[]).includes(field)
      )
    );
    return Object.keys(errors).length ? { values: {}, errors } : { values, errors: {} };
  };
}
