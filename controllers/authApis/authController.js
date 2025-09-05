export const loggingIn = async (req, res) => {
  const { gmail, password } = req.body;

  if (!gmail || !password) {
    res.status(400).json({
      message: "Please provide all fields",
      error: "Gmail or Password is incorrect",
    });
    return;
  }

  try {
    const user = await User.findOne({ gmail });
    if (!user) {
      res.status(400).json({
        message: "User not found please register first to continue",
      });
      return;
    }

    if (!user.isVerified)
      return res.status(400).json({ message: "OTP is not verified" });

    const compared = await bcrypt.compare(password, user.password);
    if (!compared) {
      res
        .status(401)
        .json({ message: "gmail or password is incorrect" });
      return;
    }

    const getToken = (id) => {
      return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: "30m",
      });
    };

    const token = getToken(user._id);
    return res
      .cookie("token", token, { httpOnly: true, sameSite: "strict" })
      .status(200)
      .json({ message: "Login Successful proceed to make a post" });
  } catch (error) {
    res.status(500).json(error);
  }
};

export const passwordResetRequest = async (req, res) => {
  const { gmail } = req.body;

  try {
    const user = await User.findOne({ gmail });
    if (!user) {
      res.status(400).json({
        message: "User not found please register first to continue",
      });
      return;
    }

    const { passwordResetToken, otpExpires } = generateOTP();
    user.passwordResetToken = passwordResetToken;
    user.passwordResetExpires = otpExpires;
    await user.save();

    res
      .status(200)
      .json({ message: "Password reset request created successfully" });
  } catch (error) {
    console.log(error);
  }
};

export const passwordReset = async (req, res) => {
  const { token, newPassword } = req.body;

  try {
    const user = await User.findOne({
      passwordResetToken: token,
      passwordResetExpires: { $gt: Date.now() },
    });
    if (!user)
      return res.status(400).json({
        message: "Password reset token is invalid or expired",
      });

    user.password = bcrypt.hashSync(newPassword, 10);
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;

    await user.save();
    res.status(200).json({
      message: "Password reset successfully, proceed to login with your new password",
    });
  } catch (error) {
    console.log(error);
  }
};
