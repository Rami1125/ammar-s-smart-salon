import team from "@/assets/images/barber_team_1795920145967.jpg";
import kid from "@/assets/images/barber_kid_1795920144948.jpg";
import gel from "@/assets/images/barber_gel_1795920146537.jpg";
import designs from "@/assets/images/barber_designs_1795920145406.jpg";
import kidsParty from "@/assets/images/barber_kids_party_1795920147046.jpg";
import fade from "@/assets/images/barber_fade_1795920145577.jpg";
import blackMask from "@/assets/images/barber_black_mask_1795920146624.jpg";
import salon from "@/assets/images/barber_salon_1795920146489.jpg";
import salon from "@/assets/images/cc.jpg";
export const IMAGES: Record<string, string> = {
  team,
  kid,
  gel,
  designs,
  "kids-party": kidsParty,
  fade,
  "black-mask": blackMask,
  salon,
};

export const GALLERY = ["fade", "designs", "kid", "salon", "team", "kids-party"] as const;
