import { getDataProvider } from '../../providers';
import type { ElementPreset, ElementTypeDefinition } from '../../types/cms';

export const elementService = {
  listElementTypes(): Promise<ElementTypeDefinition[]> {
    return getDataProvider().listElementTypes();
  },

  getElementTypeById(id: string): Promise<ElementTypeDefinition | null> {
    return getDataProvider().getElementTypeById(id);
  },

  listElementPresets(elementTypeId?: string): Promise<ElementPreset[]> {
    return getDataProvider().listElementPresets(elementTypeId);
  },
};
