import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const servicesQuery = queryOptions({
  queryKey: ["services"],
  queryFn: async () => {
    const { data, error } = await supabase.from("services").select("*").eq("active", true).order("sort");
    if (error) throw error;
    return data;
  },
});

export const productsQuery = queryOptions({
  queryKey: ["products"],
  queryFn: async () => {
    const { data, error } = await supabase.from("products").select("*").eq("active", true).order("sort");
    if (error) throw error;
    return data;
  },
});

export function todayInIsrael() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date());
}

export const openDaysQuery = queryOptions({
  queryKey: ["open-days"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("working_days").select("*").gte("day", todayInIsrael()).order("day").limit(30);
    if (error) throw error;
    return data;
  },
});

export const availabilityQuery = (day: string, serviceId: string) =>
  queryOptions({
    queryKey: ["availability", day, serviceId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_availability", { _day: day, _service_id: serviceId });
      if (error) throw error;
      return data;
    },
    refetchInterval: 30_000,
  });

export function formatDay(day: string, lang: "ar" | "he") {
  return new Intl.DateTimeFormat(lang === "ar" ? "ar" : "he-IL", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })
    .format(new Date(day + "T00:00:00Z"));
}
