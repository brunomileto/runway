import { render, screen } from "@testing-library/react-native";
import App from "../App";

describe("App", () => {
  it("renders the title", () => {
    render(<App />);
    expect(screen.getByText("AI React Native Boilerplate")).toBeTruthy();
  });
});
