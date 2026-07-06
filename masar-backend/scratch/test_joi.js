import Joi from "joi";
import { updateUserSchema } from "../src/module/user/user.validation.js";

const testPayloads = [
  // 1. Expected payload
  {
    name: "Masar Super Admin",
    email: "superadmin@masar.local",
    phone: "201000000001",
    roleId: 5,
    branchId: 1,
    profileImage: "https://example.com/image.png",
    status: "active",
    isActive: true,
    isBlocked: false,
  },
  // 2. Payload with empty password string
  {
    name: "Masar Super Admin",
    email: "superadmin@masar.local",
    password: "",
  },
  // 3. Payload with string IDs
  {
    name: "Masar Super Admin",
    roleId: "5",
    branchId: "1",
  }
];

testPayloads.forEach((payload, index) => {
  console.log(`\n=== Test Case ${index + 1} ===`);
  console.log("Payload:", payload);
  const { error, value } = updateUserSchema.body.validate(payload, {
    abortEarly: false,
    allowUnknown: true,
    stripUnknown: true,
  });
  if (error) {
    console.log("❌ Validation Error:", error.details.map(d => d.message).join(", "));
  } else {
    console.log("✅ Validation Succeeded! Value:", value);
  }
});
