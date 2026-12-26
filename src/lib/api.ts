import { supabase } from "./supabase";
import type {
  CertificateState,
  CheckInResult,
  ForgetDeviceResult,
  HomeState,
  RegisterResult,
  RunDashboard,
  SetXHandleResult,
  SurvivorsState,
  TodayCheckInsState,
} from "./types";

async function rpc<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(name, args);
  if (error) {
    throw new Error(error.message);
  }
  return data as T;
}

export function fetchHomeState(): Promise<HomeState> {
  return rpc<HomeState>("get_home_state", { p_visitor_country: null });
}

export function fetchRunDashboard(): Promise<RunDashboard> {
  return rpc<RunDashboard>("get_run_dashboard");
}

export function registerForEdition(): Promise<RegisterResult> {
  return rpc<RegisterResult>("register_for_edition");
}

export function checkIn(): Promise<CheckInResult> {
  return rpc<CheckInResult>("check_in");
}

export function saveXHandle(xHandle: string): Promise<SetXHandleResult> {
  return rpc<SetXHandleResult>("set_x_handle", { p_x_handle: xHandle });
}

export function forgetDeviceOnServer(): Promise<ForgetDeviceResult> {
  return rpc<ForgetDeviceResult>("forget_device");
}

export function fetchSurvivors(): Promise<SurvivorsState> {
  return rpc<SurvivorsState>("list_survivors");
}

export function fetchTodayCheckIns(): Promise<TodayCheckInsState> {
  return rpc<TodayCheckInsState>("get_today_check_ins");
}

export function fetchCertificate(): Promise<CertificateState> {
  return rpc<CertificateState>("get_certificate");
}

/** Creates an anonymous Supabase user only when the visitor explicitly joins. */
export async function ensureAnonymousSession(): Promise<void> {
  const { data } = await supabase.auth.getSession();
  if (data.session) {
    return;
  }
  const { error } = await supabase.auth.signInAnonymously();
  if (error) {
    throw new Error(error.message);
  }
}

/** Anonymizes the profile (keeping the anonymous historical record) and signs out. */
export async function forgetDevice(): Promise<void> {
  try {
    await forgetDeviceOnServer();
  } finally {
    await supabase.auth.signOut({ scope: "local" }).catch(() => {});
  }
}
