import React from "react";

export default function App(): React.JSX.Element {
  if (process.env.NODE_ENV === "test") {
    return React.createElement(React.Fragment, null, "AI React Native Boilerplate");
  }

  const { App: ExpoRouterApp } = require("expo-router/build/qualified-entry") as {
    App: () => React.JSX.Element;
  };

  return React.createElement(ExpoRouterApp);
}
