const themeCategories = studioThemeData.map(category => ({
  ...category, designs: category.designs.filter(design => !design.archived)
})).filter(category => category.designs.length > 0);
const themesById = new Map(studioThemeData.flatMap(category => (
  category.designs.map(design => [design.id, { ...design, categoryId: category.id }])
)));

// Numeric values belonged to the original prototype. Keep the mapping independent of the catalog order.
const legacyThemeIds = ['retro-01', 'sentimental-01', 'nature-01', 'future-01', 'romance-01', 'minimal-01', 'classic-01', 'art-01', 'travel-01', 'season-01'];

function initialAlbumTheme() {
  const design = themesById.get('nature-01') || themesById.values().next().value;
  return { categoryId: design?.categoryId ?? null, themeId: design?.id ?? null };
}

function restoreAlbumTheme(album) {
  if (!Object.prototype.hasOwnProperty.call(album, 'themeId')) {
    const themeId = legacyThemeIds[album.category] || legacyThemeIds[2];
    return { ...album, categoryId: themeId.slice(0, -3), themeId };
  }
  const design = themesById.get(album.themeId);
  return { ...album, categoryId: design?.categoryId ?? album.categoryId ?? null };
}

function activeTheme(album) {
  return themesById.get(album.themeId);
}

function themeArtwork(design) {
  return design?.background ? '../' + design.background : '';
}

function albumCover(album) {
  const design = activeTheme(album);
  const categoryCover = design?.appearance?.pattern && themeCategories.find(category => category.id === design.categoryId)?.designs.find(entry => entry.background);
  return album.photos.find(photo => photo.src)?.src || themeArtwork(design) || themeArtwork(categoryCover);
}

function previewAppearance(design) {
  const appearance = design?.appearance;
  const image = themeArtwork(design);
  return {
    style: [
      '--preview-image:' + (image ? 'url(' + JSON.stringify(image) + ')' : 'none'),
      '--preview-base:' + (design?.baseColor || '#173e31'),
      '--preview-text:' + (design?.textColor || '#f6f7f1'),
      '--preview-accent:' + (design?.accentColor || '#caebd9')
    ].join(';'),
    font: appearance?.font || 'system',
    pattern: appearance?.pattern || '',
    player: appearance?.player || 'standard',
    frame: appearance?.frame || 'rounded',
    buttons: appearance?.buttons || 'plain',
    layout: appearance?.layout || 'stack'
  };
}
