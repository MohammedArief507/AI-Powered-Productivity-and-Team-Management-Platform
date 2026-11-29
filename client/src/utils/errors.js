// Turns any Axios error into a message we can show to the user
export const getErrorMessage = (error) => {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.request) return 'Cannot reach the server. Check that the backend is running.';
  return 'Something went wrong. Please try again.';
};
