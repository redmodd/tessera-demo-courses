export function onTabKeydown(e) {
  const tabs = [...e.currentTarget.parentElement.children];
  const i = tabs.indexOf(e.currentTarget);
  const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: -1 }[e.key];
  if (next === undefined) return;
  e.preventDefault();
  const tab = tabs.at(next % tabs.length);
  tab.click();
  tab.focus();
}
