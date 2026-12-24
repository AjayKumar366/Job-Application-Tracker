import { render, screen } from "@testing-library/react";
import App from "./App";
import api from "./api/client";

jest.mock(
  "react-router-dom",
  () => {
    const React = require("react");
    return {
      BrowserRouter: ({ children }) => <div>{children}</div>,
      Routes: ({ children }) => {
        const path = globalThis.location.pathname;
        const routes = React.Children.toArray(children);
        const match =
          routes.find((r) => r.props?.path === path) ||
          routes.find((r) => r.props?.path === "*");
        return match ? match.props.element : null;
      },
      Route: () => null,
      Navigate: ({ to }) => <div data-testid="redirect" data-to={to} />,
      Link: ({ children, to }) => <a href={to}>{children}</a>,
      NavLink: ({ children, to }) => <a href={to}>{children}</a>,
      useNavigate: () => jest.fn(),
      useLocation: () => ({
        pathname: globalThis.location.pathname,
        search: globalThis.location.search
      })
    };
  },
  { virtual: true }
);

jest.mock("./api/client", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn()
  }
}));

beforeEach(() => {
  jest.clearAllMocks();
});

test("redirects unauthenticated users from /Dashboard to /Login", async () => {
  window.history.pushState({}, "", "/Dashboard");
  api.get.mockRejectedValueOnce({ response: { status: 401 } });

  render(<App />);

  const redirect = await screen.findByTestId("redirect");
  expect(redirect).toHaveAttribute("data-to", "/Login");
  expect(api.get).toHaveBeenCalledWith("/auth/me");
});

test("redirects authenticated users from /Login to /Dashboard", async () => {
  window.history.pushState({}, "", "/Login");
  api.get.mockResolvedValueOnce({
    data: { name: "Ajay", email: "ajay@example.com" }
  });

  render(<App />);

  const redirect = await screen.findByTestId("redirect");
  expect(redirect).toHaveAttribute("data-to", "/Dashboard");
  expect(api.get).toHaveBeenCalledWith("/auth/me");
});