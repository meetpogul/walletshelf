// The fields a person did not change in an edit form. Writing those back would
// undo whatever moved them since the form was filled in: an entry, a payment.
export function untouchedFields<Name extends string>(
  formData: FormData,
  names: readonly Name[],
): Name[] {
  return names.filter((name) => {
    const loaded = formData.get(`loaded_${name}`);

    return loaded !== null && plain(loaded) === plain(formData.get(name));
  });
}

// "1,000.00" and "1000" are the same figure.
function plain(value: FormDataEntryValue | null) {
  const text = String(value ?? "")
    .replace(/,/g, "")
    .trim();

  return text !== "" && Number.isFinite(Number(text))
    ? String(Number(text))
    : text;
}
