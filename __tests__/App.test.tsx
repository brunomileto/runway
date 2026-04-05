import { render } from "@testing-library/react-native";
import App from "../App";

describe("App", () => {
  it("renders the title", () => {
    const { toJSON } = render(<App />);
    expect(toJSON()).toBe("AI React Native Boilerplate");
  });
});
