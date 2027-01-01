import { forgotPassword } from "../controllers/authController.js";
import User from "../models/User.js";

describe("password reset availability", () => {
  it.each(["production", undefined])("does not expose a reset token with NODE_ENV=%s", async (nodeEnv) => {
    const originalNodeEnv = process.env.NODE_ENV;
    const originalFrontendUrl = process.env.FRONTEND_URL;
    const findOne = jest.spyOn(User, "findOne");
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      getHeader: jest.fn(),
    };

    if (nodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = nodeEnv;
    process.env.FRONTEND_URL = "http://localhost:32173";

    try {
      await forgotPassword({ body: { email: "reader@example.com" } }, res);

      expect(res.status).toHaveBeenCalledWith(503);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        status: "error",
        error: expect.objectContaining({ code: "PASSWORD_RESET_UNAVAILABLE" }),
      }));
      expect(findOne).not.toHaveBeenCalled();
      expect(JSON.stringify(res.json.mock.calls[0][0])).not.toMatch(/resetToken|resetUrl|token=/);
    } finally {
      findOne.mockRestore();
      if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = originalNodeEnv;
      if (originalFrontendUrl === undefined) delete process.env.FRONTEND_URL;
      else process.env.FRONTEND_URL = originalFrontendUrl;
    }
  });
});
