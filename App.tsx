import "@expo/metro-runtime";
import React from "react";
import "./global.css";

import { registerRootComponent } from "expo";

function App(): React.JSX.Element {
  if (process.env.NODE_ENV === "test") {
    return React.createElement(React.Fragment, null, "AI React Native Boilerplate");
  }

  const { App: ExpoRouterApp } = require("expo-router/build/qualified-entry") as {
    App: () => React.JSX.Element;
  };

  return React.createElement(ExpoRouterApp);
}

registerRootComponent(App);

export default App;
