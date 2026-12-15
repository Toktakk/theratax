export type PublicUser = {
  id: number;
  email: string;
  name: string;
  businessName: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  postcode: string | null;
  defaultHourlyRatePence: number;
  weekdayGuaranteePence: number;
  weekendGuaranteePence: number;
  taxSetAsidePence: number;
};

export function toPublicUser(user: PublicUser): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    businessName: user.businessName,
    addressLine1: user.addressLine1,
    addressLine2: user.addressLine2,
    city: user.city,
    postcode: user.postcode,
    defaultHourlyRatePence: user.defaultHourlyRatePence,
    weekdayGuaranteePence: user.weekdayGuaranteePence,
    weekendGuaranteePence: user.weekendGuaranteePence,
    taxSetAsidePence: user.taxSetAsidePence,
  };
}
