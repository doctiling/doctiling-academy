import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { App } from "../src/App";

export function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

/** Plays the lesson's tutorial and has the (fake) YouTube player report it ended: that is what marks a lesson. */
export async function watchTutorial() {
  const { screen, act } = await import("@testing-library/react");
  const userEvent = (await import("@testing-library/user-event")).default;
  await userEvent.click(screen.getByRole("button", { name: /Reproducir video/ }));
  const frame = document.querySelector("iframe")!;
  act(() => {
    window.dispatchEvent(new MessageEvent("message", {
      data: JSON.stringify({ event: "infoDelivery", info: { playerState: 0, currentTime: 300, duration: 300 } }),
      source: frame.contentWindow,
    }));
  });
}
