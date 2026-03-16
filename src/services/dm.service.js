import axios from 'axios';

const GRAPH_API = 'https://graph.instagram.com/v21.0';

export const dmService = {
  async send({ accountId, recipientId, message }) {
    const url = `${GRAPH_API}/${accountId}/messages`;
    await axios.post(url, {
      recipient: { id: recipientId },
      message: { text: message },
    }, {
      headers: { Authorization: `Bearer ${process.env.IG_ACCESS_TOKEN}` },
    });
  },
};
