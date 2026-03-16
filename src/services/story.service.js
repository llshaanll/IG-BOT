import { dmService } from './dm.service.js';

export const storyService = {
  async send(payload) {
    await dmService.send(payload);
  },
};
