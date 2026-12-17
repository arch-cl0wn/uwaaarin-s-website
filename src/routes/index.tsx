import { createFileRoute } from "@tanstack/react-router";
import { PhoneFrame } from "@/components/PhoneFrame";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "libwa.so ♡ phone memory" },
      {
        name: "description",
        content:
          "uwaaarin shrine website made by my gorgeous awesome sauce husband, ji.",
      },
      { property: "og:title", content: "libwa.so ♡ phone memory" },
      {
        property: "og:description",
        content:
          "uwaaarin shrine website made by my gorgeous awesome sauce husband, ji.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  return <PhoneFrame />;
}
