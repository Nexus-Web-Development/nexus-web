/**
 * A link to an element on this page. It scrolls and moves focus there,
 * and leaves the address and the Back button alone.
 */
export default function JumpLink({ to, children, ...props }) {
  function jump(event) {
    const target = document.getElementById(to);
    if (!target) return;
    event.preventDefault();
    if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.scrollIntoView();
  }
  return (
    <a href={"#" + to} onClick={jump} {...props}>
      {children}
    </a>
  );
}
