import { dmService } from './dm.service.js';
import { commentService } from './comment.service.js';
import { storyService } from './story.service.js';

export const services = {
  dm: dmService,
  comment: commentService,
  story_reply: storyService,
};
