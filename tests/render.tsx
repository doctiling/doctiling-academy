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
