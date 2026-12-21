import type { BuddyAnswer, BuddyForm } from "./models";
import type { DiscoveryRequest } from "./search";

type Assert<T extends true> = T;
type Reject<T, U> = T extends U ? false : true;
export type PreventInvalidMediaKind = Assert<Reject<"show", BuddyForm["type"]>>;
export type PreventProviderString = Assert<Reject<{formKey:"watchProvider";propertyId:string}, BuddyAnswer>>;
export type PreventLanguageNumber = Assert<Reject<{formKey:"languages";propertyId:number}, BuddyAnswer>>;
export type PreventArbitraryFormKey = Assert<Reject<{formKey:"unknown";propertyId:string}, BuddyAnswer>>;
export type NoCredentialsInDomainRequest = Assert<Reject<"api_key", keyof DiscoveryRequest["params"]>>;
