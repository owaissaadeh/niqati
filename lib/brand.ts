/** كل ما يخص الاسم والأسعار بمكان واحد. غيّر الاسم من هون وبيتغيّر بكل الموقع. */
export const brand = {
  name: "كالعادة",
  nameEn: "Kalaada",
  /** أسعار مقترحة بالدينار، مش نهائية. */
  priceMonthly: 10,
  priceYearly: 100,
  trialDays: 30,
  /** رقم واتساب الدعم بصيغة دولية بدون +، مثل 9627XXXXXXXX. فاضي = الزر ما بيظهر. */
  whatsapp: process.env.SUPPORT_WHATSAPP ?? "",
  /** الاسم المستعار على كليك لاستقبال الاشتراكات. فاضي = ما بيظهر. */
  cliqAlias: process.env.CLIQ_ALIAS ?? "",
};
