import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { 
  Mail, 
  Phone, 
  MapPin, 
  Clock, 
  Send,
  MessageSquare,
  Users,
  Headphones
} from "lucide-react";

const Contact = () => {
  const primaryColor = "hsl(312deg, 28.04%, 41.96%)";
  const primaryLight = "hsl(312deg, 28.04%, 50%)";
  const primaryDark = "hsl(312deg, 28.04%, 35%)";
  
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    company: "",
    phone: "",
    subject: "",
    message: "",
    inquiryType: ""
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateForm = () => {
    const errors = [];
    
    if (!formData.firstName.trim()) errors.push("First name is required");
    if (!formData.lastName.trim()) errors.push("Last name is required");
    if (!formData.email.trim()) errors.push("Email is required");
    if (!formData.company.trim()) errors.push("Company is required");
    if (!formData.subject.trim()) errors.push("Subject is required");
    if (!formData.message.trim()) errors.push("Message is required");
    if (!formData.inquiryType) errors.push("Please select an inquiry type");
    
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (formData.email && !emailRegex.test(formData.email)) {
      errors.push("Please enter a valid email address");
    }
    
    // Phone validation (optional but if provided, should be valid)
    if (formData.phone && formData.phone.length < 10) {
      errors.push("Please enter a valid phone number");
    }
    
    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const errors = validateForm();
    
    if (errors.length > 0) {
      toast({
        title: "Form Validation Error",
        description: errors[0],
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    
    // Simulate form submission
    setTimeout(() => {
      toast({
        title: "Message Sent Successfully!",
        description: "Thank you for contacting us. We'll get back to you within 24 hours.",
      });
      
      // Reset form
      setFormData({
        firstName: "",
        lastName: "",
        email: "",
        company: "",
        phone: "",
        subject: "",
        message: "",
        inquiryType: ""
      });
      
      setIsSubmitting(false);
    }, 2000);
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const contactMethods = [
    {
      icon: Mail,
      title: "Email Us",
      description: "Send us an email anytime",
      contact: "contact@manufactureos.com",
      action: "mailto:contact@manufactureos.com"
    },
    {
      icon: Phone,
      title: "Call Us",
      description: "Mon-Fri from 8am to 6pm EST",
      contact: "+1 (555) 123-4567",
      action: "tel:+15551234567"
    },
    {
      icon: MessageSquare,
      title: "Live Chat",
      description: "Chat with our support team",
      contact: "Available 24/7",
      action: "#"
    },
    {
      icon: MapPin,
      title: "Visit Us",
      description: "Come say hello at our office",
      contact: "123 Industry Ave, Manufacturing City, MC 12345",
      action: "#"
    }
  ];

  return (
    <div className="min-h-screen bg-white">
      <Navigation />
      
      {/* Hero Section */}
      <section 
        className="py-20 text-white"
        style={{ backgroundColor: primaryColor }}
      >
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-6xl font-bold mb-6">
            Contact Us
          </h1>
          <p className="text-xl md:text-2xl opacity-90 max-w-3xl mx-auto">
            Ready to transform your manufacturing operations? 
            Get in touch with our team of experts.
          </p>
        </div>
      </section>

      {/* Contact Methods */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
            {contactMethods.map((method, index) => {
              const Icon = method.icon;
              return (
                <Card key={index} className="text-center p-6 hover:shadow-lg transition-all duration-300 bg-white border-0">
                  <CardContent className="pt-6">
                    <div 
                      className="h-16 w-16 rounded-full flex items-center justify-center mx-auto mb-4"
                      style={{ backgroundColor: `${primaryColor}15`, color: primaryColor }}
                    >
                      <Icon className="h-8 w-8" />
                    </div>
                    <h3 className="text-xl font-bold mb-2 text-gray-900">{method.title}</h3>
                    <p className="text-gray-600 mb-3">{method.description}</p>
                    <a 
                      href={method.action}
                      className="font-medium hover:underline"
                      style={{ color: primaryColor }}
                    >
                      {method.contact}
                    </a>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Contact Form */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* Form */}
            <Card className="p-8 bg-white border border-gray-200 shadow-sm">
              <CardHeader>
                <CardTitle className="text-2xl flex items-center text-gray-900">
                  <Send className="mr-3 h-6 w-6" style={{ color: primaryColor }} />
                  Send us a Message
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Name Fields */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="firstName" className="text-gray-700">First Name *</Label>
                      <Input
                        id="firstName"
                        value={formData.firstName}
                        onChange={(e) => handleInputChange("firstName", e.target.value)}
                        placeholder="John"
                        required
                        className="border-gray-300 focus:border-gray-400"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lastName" className="text-gray-700">Last Name *</Label>
                      <Input
                        id="lastName"
                        value={formData.lastName}
                        onChange={(e) => handleInputChange("lastName", e.target.value)}
                        placeholder="Doe"
                        required
                        className="border-gray-300 focus:border-gray-400"
                      />
                    </div>
                  </div>

                  {/* Contact Fields */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="email" className="text-gray-700">Email *</Label>
                      <Input
                        id="email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => handleInputChange("email", e.target.value)}
                        placeholder="john@company.com"
                        required
                        className="border-gray-300 focus:border-gray-400"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone" className="text-gray-700">Phone</Label>
                      <Input
                        id="phone"
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => handleInputChange("phone", e.target.value)}
                        placeholder="+1 (555) 123-4567"
                        className="border-gray-300 focus:border-gray-400"
                      />
                    </div>
                  </div>

                  {/* Company */}
                  <div className="space-y-2">
                    <Label htmlFor="company" className="text-gray-700">Company *</Label>
                    <Input
                      id="company"
                      value={formData.company}
                      onChange={(e) => handleInputChange("company", e.target.value)}
                      placeholder="Your Company Name"
                      required
                      className="border-gray-300 focus:border-gray-400"
                    />
                  </div>

                  {/* Inquiry Type */}
                  <div className="space-y-2">
                    <Label htmlFor="inquiryType" className="text-gray-700">Inquiry Type *</Label>
                    <Select value={formData.inquiryType} onValueChange={(value) => handleInputChange("inquiryType", value)}>
                      <SelectTrigger className="border-gray-300 focus:border-gray-400">
                        <SelectValue placeholder="Select inquiry type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="sales">Sales Inquiry</SelectItem>
                        <SelectItem value="demo">Request Demo</SelectItem>
                        <SelectItem value="support">Technical Support</SelectItem>
                        <SelectItem value="partnership">Partnership</SelectItem>
                        <SelectItem value="general">General Question</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Subject */}
                  <div className="space-y-2">
                    <Label htmlFor="subject" className="text-gray-700">Subject *</Label>
                    <Input
                      id="subject"
                      value={formData.subject}
                      onChange={(e) => handleInputChange("subject", e.target.value)}
                      placeholder="How can we help you?"
                      required
                      className="border-gray-300 focus:border-gray-400"
                    />
                  </div>

                  {/* Message */}
                  <div className="space-y-2">
                    <Label htmlFor="message" className="text-gray-700">Message *</Label>
                    <Textarea
                      id="message"
                      value={formData.message}
                      onChange={(e) => handleInputChange("message", e.target.value)}
                      placeholder="Tell us more about your needs..."
                      rows={5}
                      required
                      className="border-gray-300 focus:border-gray-400"
                    />
                  </div>

                  <Button 
                    type="submit" 
                    className="w-full text-white"
                    style={{ backgroundColor: primaryColor }}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Sending..." : "Send Message"}
                    <Send className="ml-2 h-4 w-4" />
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Contact Info & Hours */}
            <div className="space-y-8">
              <Card className="p-8 bg-white border border-gray-200 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-2xl flex items-center text-gray-900">
                    <Users className="mr-3 h-6 w-6" style={{ color: primaryColor }} />
                    Our Team
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-gray-600 leading-relaxed">
                    Our expert team is here to help you every step of the way. 
                    From initial consultation to ongoing support, we're committed 
                    to your success.
                  </p>
                  <div className="space-y-3">
                    <div className="flex items-center space-x-3 text-gray-700">
                      <Headphones className="h-5 w-5" style={{ color: primaryColor }} />
                      <span>24/7 Technical Support</span>
                    </div>
                    <div className="flex items-center space-x-3 text-gray-700">
                      <Users className="h-5 w-5" style={{ color: primaryColor }} />
                      <span>Dedicated Account Manager</span>
                    </div>
                    <div className="flex items-center space-x-3 text-gray-700">
                      <Clock className="h-5 w-5" style={{ color: primaryColor }} />
                      <span>Response within 2 hours</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="p-8 bg-white border border-gray-200 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-2xl flex items-center text-gray-900">
                    <Clock className="mr-3 h-6 w-6" style={{ color: primaryColor }} />
                    Business Hours
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between text-gray-700">
                      <span>Monday - Friday</span>
                      <span className="font-medium">8:00 AM - 6:00 PM EST</span>
                    </div>
                    <div className="flex justify-between text-gray-700">
                      <span>Saturday</span>
                      <span className="font-medium">10:00 AM - 4:00 PM EST</span>
                    </div>
                    <div className="flex justify-between text-gray-700">
                      <span>Sunday</span>
                      <span className="font-medium">Emergency Support Only</span>
                    </div>
                    <hr className="my-4 border-gray-200" />
                    <p className="text-sm text-gray-600">
                      For urgent technical issues outside business hours, 
                      our emergency support team is available 24/7.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Contact;