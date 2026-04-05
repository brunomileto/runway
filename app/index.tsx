import { router } from "expo-router";
import { useEffect } from "react";

export default function IndexScreen(): null {
  useEffect(() => {
    router.replace("/onboarding");
  }, []);

  return null;
}
