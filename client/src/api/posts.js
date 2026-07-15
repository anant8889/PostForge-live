import client from './client';

export const listPosts = (params) => client.get('/posts', { params }).then((r) => r.data);
export const getCalendarPosts = (params) =>
  client.get('/posts/calendar', { params }).then((r) => r.data);
export const getPost = (id) => client.get(`/posts/${id}`).then((r) => r.data);
export const createPost = (payload) => client.post('/posts', payload).then((r) => r.data);
export const updatePost = ({ id, ...payload }) =>
  client.put(`/posts/${id}`, payload).then((r) => r.data);
export const autosavePost = ({ id, ...payload }) =>
  client.patch(`/posts/${id}/autosave`, payload).then((r) => r.data);
export const reschedulePost = ({ id, scheduledDate }) =>
  client.patch(`/posts/${id}/reschedule`, { scheduledDate }).then((r) => r.data);
export const publishPost = (id) => client.post(`/posts/${id}/publish`).then((r) => r.data);
export const deletePost = (id) => client.delete(`/posts/${id}`);

export const getAnalyticsOverview = () => client.get('/analytics/overview').then((r) => r.data);
export const getUpcoming = () => client.get('/analytics/upcoming').then((r) => r.data);
