import { useNavigate } from "react-router-dom";
import { useApiMutation } from "../../hooks/useApi";

type LoginResponse = {
  token: string;
  refreshToken?: string;
  user?: {
    name?: string;
    email?: string;
    type?: string;
    role?: string;
    _id?: string;
  };
};

// Custom hook for admin login
export const useLogin = () => {
  const navigate = useNavigate();
  return useApiMutation<LoginResponse>("user/admin-login", {
    onSuccess: (data) => {
      localStorage.setItem("authToken", data.token);
      if (data.refreshToken) {
        localStorage.setItem("refreshToken", data.refreshToken);
      }
      if (data.user) {
        localStorage.setItem(
          "user",
          JSON.stringify({
            ...data.user,
            role: data.user.type || data.user.role || "admin",
          })
        );
      }
      navigate("/home");
    },
  });
};
