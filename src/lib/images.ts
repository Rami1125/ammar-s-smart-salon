import team from "@/assets/team.jpg.asset.json";
import kid from "@/assets/kid.jpg.asset.json";
import gel from "@/assets/gel.jpg.asset.json";
import designs from "@/assets/designs.jpg.asset.json";
import kidsParty from "@/assets/kids-party.jpg.asset.json";
import fade from "@/assets/fade.jpg.asset.json";
import blackMask from "@/assets/black-mask.jpg.asset.json";
import salon from "@/assets/salon.jpg.asset.json";

export const IMAGES: Record<string, string> = {
  team: team.url,
  kid: kid.url,
  gel: gel.url,
  designs: designs.url,
  "kids-party": kidsParty.url,
  fade: fade.url,
  "black-mask": blackMask.url,
  salon: salon.url,
};

export const GALLERY = ["fade", "designs", "kid", "salon", "team", "kids-party"] as const;
