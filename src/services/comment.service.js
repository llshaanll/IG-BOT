import axios from 'axios';

const GRAPH_API = 'https://graph.instagram.com/v21.0';

export const commentService = {
  async send({ commentId, message }) {
    const url = `${GRAPH_API}/${commentId}/replies`;
    await axios.post(url, {
      message,
    }, {
      headers: { Authorization: `Bearer ${process.env.IG_ACCESS_TOKEN}` },
    });
  },
};
