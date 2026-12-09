export const AudienceEvents = {
  SIGN_UP: 'sign_up',
  SIGN_IN: 'sign_in',
  WISHLIST_ADD: 'wishlist_add',
  WISHLIST_REMOVE: 'wishlist_remove',
  PURCHASE: 'purchase',

  GAME_LAUNCH: 'game_launch',
  PROGRESSION: 'progression',
  RESOURCE: 'resource',

  EMAIL_ACQUIRED: 'email_acquired',
  GAME_PAGE_VIEWED: 'game_page_viewed',
  LINK_CLICKED: 'link_clicked',
  BUTTON_CLICKED: 'button_clicked',
  ACHIEVEMENT_UNLOCKED: 'achievement_unlocked',
  MILESTONE_REACHED: 'milestone_reached',
} as const;

export interface SignUpProperties {
  method?: string;
}

export interface SignInProperties {
  method?: string;
}

export interface WishlistAddProperties {
  game_id: string;
  source?: string;
  platform?: string;
}

export interface WishlistRemoveProperties {
  game_id: string;
}

export interface PurchaseProperties {
  currency: string;
  // String, not number: avoids floating-point precision loss.
  value: string;
  item_id?: string;
  item_name?: string;
  quantity?: number;
  transaction_id?: string;
}

export interface GameLaunchProperties {
  platform?: string;
  version?: string;
  build_id?: string;
}

export type ProgressionStatus = 'start' | 'complete' | 'fail';

export interface ProgressionProperties {
  status: ProgressionStatus;
  world?: string;
  level?: string;
  stage?: string;
  score?: number;
  duration_sec?: number;
}

export type ResourceFlow = 'sink' | 'source';

export interface ResourceProperties {
  flow: ResourceFlow;
  currency: string;
  amount: number;
  item_type?: string;
  item_id?: string;
}

export interface EmailAcquiredProperties {
  /**
   * The player's email address. Never sent in the event itself; sent only as
   * part of the consent identify (see `marketingConsent`). `{ email }` without
   * `marketingConsent: true` records no email or consent.
   */
  email?: string;
  /**
   * `true` means the studio attests it collected marketing consent properly;
   * the SDK then records the player as subscribed. Absent or `false` means no
   * consent is recorded and the player is not emailable. The consent identify
   * is sent only when this is `true`, `email` is a valid address and the SDK
   * consent level is `'full'`; otherwise nothing is recorded. Repeated calls
   * resend the identify. The consent identify lowercases the email whereas
   * `identify()` sends the id as given, so use the same casing in both.
   */
  marketingConsent?: boolean;
  source?: string;
}

export interface GamePageViewedProperties {
  game_id: string;
  game_name?: string;
  slug?: string;
}

export interface LinkClickedProperties {
  url: string;
  label?: string;
  source?: string;
  /** Only set by auto-capture. */
  element_id?: string;
  /** Only set by auto-capture. */
  outbound?: boolean;
}

export interface ButtonClickedProperties {
  button_text?: string;
  element_id?: string;
  element_type?: string;
}

export type AchievementType = 'onboarding' | 'progression' | 'mastery' | 'social' | 'collection';

export interface AchievementUnlockedProperties {
  achievement_id: string;
  achievement_name: string;
  achievement_type?: AchievementType;
}

export interface MilestoneReachedProperties {
  // Not `name`: a bare top-level `name` is read as the player's name.
  milestone_name: string;
}

interface EventPropsMap {
  sign_up: SignUpProperties;
  sign_in: SignInProperties;
  wishlist_add: WishlistAddProperties;
  wishlist_remove: WishlistRemoveProperties;
  purchase: PurchaseProperties;
  game_launch: GameLaunchProperties;
  progression: ProgressionProperties;
  resource: ResourceProperties;
  email_acquired: EmailAcquiredProperties;
  game_page_viewed: GamePageViewedProperties;
  link_clicked: LinkClickedProperties;
  button_clicked: ButtonClickedProperties;
  achievement_unlocked: AchievementUnlockedProperties;
  milestone_reached: MilestoneReachedProperties;
}

export type AudienceEventName = keyof EventPropsMap;

/**
 * Required property names per reserved event, enforced at runtime by
 * `Audience.track()` (see `validateRequiredProps` in sdk.ts). `Record`, not
 * `Partial`: every event needs an entry (`[]` if none are required), so a
 * new event added to `EventPropsMap` without one fails to compile.
 */
export const REQUIRED_EVENT_PROPS: Record<AudienceEventName, readonly string[]> = {
  sign_up: [],
  sign_in: [],
  wishlist_add: ['game_id'],
  wishlist_remove: ['game_id'],
  purchase: ['currency', 'value'],
  game_launch: [],
  progression: ['status'],
  resource: ['flow', 'currency', 'amount'],
  email_acquired: [],
  game_page_viewed: ['game_id'],
  link_clicked: ['url'],
  button_clicked: [],
  achievement_unlocked: ['achievement_id', 'achievement_name'],
  milestone_reached: ['milestone_name'],
};

/**
 * Event name → property type. Falls back to `Record<string, unknown>` for
 * unknown names. Used by `sdk.track()` to type-check property shapes at the
 * call site. Invariants pinned by `sdk.test-d.ts` — run it before simplifying.
 * For example, `sdk.track('purchase', { currency: 'USD' })` fails to compile
 * because `PurchaseProperties.value` is missing.
 *
 * If you change `PropsFor` (e.g. remove `Record<string, unknown>`), run
 * `pnpm typecheck` after any edit. `sdk.test-d.ts` has deliberately-wrong
 * `sdk.track()` calls that should fail to compile. If your edit makes any
 * of them start compiling, the build breaks.
 */
export type PropsFor<E extends string> =
  E extends keyof EventPropsMap ? EventPropsMap[E] : Record<string, unknown>;
